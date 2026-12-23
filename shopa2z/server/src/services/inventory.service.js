import { INVENTORY_TX } from '../constants/commerce.js'
import { ADMIN_ROLES } from '../constants/roles.js'
import { InventoryLog } from '../models/InventoryLog.js'
import { Product } from '../models/Product.js'
import { ProductVariant } from '../models/ProductVariant.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId, paginatedMeta, parsePagination } from '../utils/slug.js'

const isAdmin = (user) => Boolean(user && ADMIN_ROLES.includes(user.role))

async function loadVariantAndProduct(variantId) {
  const id = ensureObjectId(variantId, 'variantId')
  const variant = await ProductVariant.findById(id)
  if (!variant) throw new ApiError(404, 'Product variant not found')
  const product = await Product.findById(variant.product)
  if (!product) throw new ApiError(404, 'Parent product not found')
  return { variant, product }
}

function assertInventoryOwner(product, actor) {
  if (isAdmin(actor)) return
  if (product.seller.toString() !== actor._id.toString()) {
    throw new ApiError(403, 'You can only manage inventory for your own products')
  }
}

export async function recordInventoryLog({
  productId,
  variantId,
  sellerId,
  transactionType,
  quantityChanged,
  previousStock,
  newStock,
  previousReserved,
  newReserved,
  referenceType = 'MANUAL',
  referenceId = '',
  reason = '',
  performedBy,
}) {
  return InventoryLog.create({
    product: productId,
    variant: variantId,
    seller: sellerId,
    transactionType,
    quantityChanged,
    previousStock,
    newStock,
    previousReserved,
    newReserved,
    referenceType,
    referenceId: String(referenceId || ''),
    reason: String(reason || ''),
    performedBy,
  })
}

/** Atomically adds stock (PURCHASE or RETURN_RESTOCK) and logs movement. */
export async function addStock({
  variantId,
  quantity,
  transactionType = INVENTORY_TX.PURCHASE,
  reason = '',
  referenceType = 'MANUAL',
  referenceId = '',
  actor,
}) {
  const qty = Number(quantity)
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new ApiError(400, 'Quantity to add must be a positive whole number')
  }
  const { variant, product } = await loadVariantAndProduct(variantId)
  assertInventoryOwner(product, actor)

  const updated = await ProductVariant.findOneAndUpdate(
    { _id: variant._id },
    { $inc: { stockQuantity: qty } },
    { returnDocument: 'after' },
  )
  const previousStock = updated.stockQuantity - qty

  const log = await recordInventoryLog({
    productId: product._id,
    variantId: updated._id,
    sellerId: product.seller,
    transactionType,
    quantityChanged: qty,
    previousStock,
    newStock: updated.stockQuantity,
    previousReserved: updated.reservedQuantity,
    newReserved: updated.reservedQuantity,
    referenceType,
    referenceId,
    reason,
    performedBy: actor._id,
  })

  return { variant: updated.toJSON(), log }
}

/**
 * Atomically adjusts stock (+ or -). Prevents negative stock AND prevents dropping
 * stockQuantity below reservedQuantity so already-placed orders stay covered.
 */
export async function adjustStock({
  variantId,
  delta,
  transactionType = INVENTORY_TX.MANUAL_ADJUSTMENT,
  reason,
  referenceType = 'MANUAL',
  referenceId = '',
  actor,
}) {
  const change = Number(delta)
  if (!Number.isInteger(change) || change === 0) {
    throw new ApiError(400, 'Adjustment delta must be a non-zero whole number')
  }
  if (!String(reason || '').trim()) {
    throw new ApiError(400, 'A reason is required for stock adjustments')
  }

  const { product } = await loadVariantAndProduct(variantId)
  assertInventoryOwner(product, actor)

  const filter = { _id: variantId }
  if (change < 0) {
    const needed = Math.abs(change)
    filter.$expr = { $gte: [{ $subtract: ['$stockQuantity', '$reservedQuantity'] }, needed] }
  }

  const updated = await ProductVariant.findOneAndUpdate(
    filter,
    { $inc: { stockQuantity: change } },
    { returnDocument: 'after' },
  )
  if (!updated) {
    throw new ApiError(409, 'Insufficient available stock for this reduction (cannot go negative or below reserved stock)')
  }

  const previousStock = updated.stockQuantity - change
  const log = await recordInventoryLog({
    productId: product._id,
    variantId: updated._id,
    sellerId: product.seller,
    transactionType,
    quantityChanged: change,
    previousStock,
    newStock: updated.stockQuantity,
    previousReserved: updated.reservedQuantity,
    newReserved: updated.reservedQuantity,
    referenceType,
    referenceId,
    reason: String(reason).trim(),
    performedBy: actor._id,
  })

  return { variant: updated.toJSON(), log }
}

/**
 * Atomically reserves stock for an order item.
 * Works safely under high concurrency on both standalone MongoDB and Atlas replica sets.
 */
export async function reserveVariantStock({ variantId, quantity, orderNumber, actorId }) {
  const qty = Number(quantity)
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new ApiError(400, 'Order quantity must be a positive whole number')
  }

  const updated = await ProductVariant.findOneAndUpdate(
    {
      _id: variantId,
      isActive: true,
      $expr: { $gte: [{ $subtract: ['$stockQuantity', '$reservedQuantity'] }, qty] },
    },
    { $inc: { reservedQuantity: qty } },
    { returnDocument: 'after' },
  )

  if (!updated) {
    return null
  }

  const product = await Product.findById(updated.product)
  await recordInventoryLog({
    productId: updated.product,
    variantId: updated._id,
    sellerId: product.seller,
    transactionType: INVENTORY_TX.ORDER_RESERVED,
    quantityChanged: -qty,
    previousStock: updated.stockQuantity,
    newStock: updated.stockQuantity,
    previousReserved: updated.reservedQuantity - qty,
    newReserved: updated.reservedQuantity,
    referenceType: 'ORDER',
    referenceId: orderNumber,
    reason: `Reserved for order ${orderNumber}`,
    performedBy: actorId,
  })

  return updated
}

/** Releases previously reserved stock (used on order cancellation or rollback). */
export async function releaseReservedStock({ variantId, quantity, orderNumber, actorId, reason }) {
  const qty = Number(quantity)
  const updated = await ProductVariant.findOneAndUpdate(
    { _id: variantId, reservedQuantity: { $gte: qty } },
    { $inc: { reservedQuantity: -qty } },
    { returnDocument: 'after' },
  )
  if (!updated) return null

  const product = await Product.findById(updated.product)
  await recordInventoryLog({
    productId: updated.product,
    variantId: updated._id,
    sellerId: product.seller,
    transactionType: INVENTORY_TX.ORDER_CANCELLED,
    quantityChanged: qty,
    previousStock: updated.stockQuantity,
    newStock: updated.stockQuantity,
    previousReserved: updated.reservedQuantity + qty,
    newReserved: updated.reservedQuantity,
    referenceType: 'ORDER',
    referenceId: orderNumber,
    reason: reason || `Released reservation for order ${orderNumber}`,
    performedBy: actorId,
  })
  return updated
}

/** Permanently deducts stock & clears reservation upon order delivery. */
export async function fulfillReservedStock({ variantId, quantity, orderNumber, actorId }) {
  const qty = Number(quantity)
  const updated = await ProductVariant.findOneAndUpdate(
    {
      _id: variantId,
      stockQuantity: { $gte: qty },
      reservedQuantity: { $gte: qty },
    },
    { $inc: { stockQuantity: -qty, reservedQuantity: -qty } },
    { returnDocument: 'after' },
  )
  if (!updated) {
    throw new ApiError(409, 'Failed to fulfill stock reservation due to inconsistent inventory state')
  }

  const product = await Product.findById(updated.product)
  await recordInventoryLog({
    productId: updated.product,
    variantId: updated._id,
    sellerId: product.seller,
    transactionType: INVENTORY_TX.ORDER_FULFILLED,
    quantityChanged: -qty,
    previousStock: updated.stockQuantity + qty,
    newStock: updated.stockQuantity,
    previousReserved: updated.reservedQuantity + qty,
    newReserved: updated.reservedQuantity,
    referenceType: 'ORDER',
    referenceId: orderNumber,
    reason: `Fulfilled order ${orderNumber}`,
    performedBy: actorId,
  })
  return updated
}

export async function updateReorderPoint({ variantId, reorderPoint, actor }) {
  const rp = Number(reorderPoint)
  if (!Number.isInteger(rp) || rp < 0) {
    throw new ApiError(400, 'Reorder point must be a non-negative whole number')
  }
  const { product } = await loadVariantAndProduct(variantId)
  assertInventoryOwner(product, actor)

  const updated = await ProductVariant.findByIdAndUpdate(
    variantId,
    { $set: { reorderPoint: rp } },
    { returnDocument: 'after', runValidators: true },
  )
  return updated.toJSON()
}

async function sellerProductIds(actor) {
  if (isAdmin(actor)) return null
  const docs = await Product.find({ seller: actor._id }).select('_id').lean()
  return docs.map((d) => d._id)
}

export async function getInventoryOverview(actor, query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const productIds = await sellerProductIds(actor)
  const match = { isActive: true }
  if (productIds) match.product = { $in: productIds }

  const [variants, summaryRows] = await Promise.all([
    ProductVariant.find(match)
      .populate({ path: 'product', select: 'name slug brand seller approvalStatus isActive' })
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit),
    ProductVariant.aggregate([
      { $match: match },
      {
        $project: {
          stockQuantity: 1,
          reservedQuantity: 1,
          available: { $max: [0, { $subtract: ['$stockQuantity', '$reservedQuantity'] }] },
          reorderPoint: 1,
        },
      },
      {
        $group: {
          _id: null,
          totalVariants: { $sum: 1 },
          totalStock: { $sum: '$stockQuantity' },
          totalReserved: { $sum: '$reservedQuantity' },
          totalAvailable: { $sum: '$available' },
          outOfStockCount: { $sum: { $cond: [{ $lte: ['$available', 0] }, 1, 0] } },
          lowStockCount: {
            $sum: {
              $cond: [
                { $and: [{ $gt: ['$available', 0] }, { $lte: ['$available', '$reorderPoint'] }] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
  ])

  const summary = summaryRows[0] || {
    totalVariants: 0,
    totalStock: 0,
    totalReserved: 0,
    totalAvailable: 0,
    outOfStockCount: 0,
    lowStockCount: 0,
  }
  delete summary._id

  return {
    summary,
    items: variants.map((v) => v.toJSON()),
    pagination: paginatedMeta(summary.totalVariants, page, limit),
  }
}

export async function getStockAlerts(actor, mode, query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const productIds = await sellerProductIds(actor)
  const base = { isActive: true }
  if (productIds) base.product = { $in: productIds }

  const filter =
    mode === 'out'
      ? { ...base, $expr: { $lte: [{ $subtract: ['$stockQuantity', '$reservedQuantity'] }, 0] } }
      : {
          ...base,
          $expr: {
            $and: [
              { $gt: [{ $subtract: ['$stockQuantity', '$reservedQuantity'] }, 0] },
              { $lte: [{ $subtract: ['$stockQuantity', '$reservedQuantity'] }, '$reorderPoint'] },
            ],
          },
        }

  const [rows, total] = await Promise.all([
    ProductVariant.find(filter)
      .populate({ path: 'product', select: 'name slug brand seller' })
      .sort({ stockQuantity: 1 })
      .skip(skip)
      .limit(limit),
    ProductVariant.countDocuments(filter),
  ])

  return { items: rows.map((v) => v.toJSON()), pagination: paginatedMeta(total, page, limit) }
}

export async function getInventoryLogs(actor, query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const filter = {}
  if (!isAdmin(actor)) filter.seller = actor._id
  if (query.variant) filter.variant = ensureObjectId(query.variant, 'variant')
  if (query.product) filter.product = ensureObjectId(query.product, 'product')
  if (query.transactionType) filter.transactionType = query.transactionType
  if (query.from || query.to) {
    filter.createdAt = {}
    if (query.from) filter.createdAt.$gte = new Date(query.from)
    if (query.to) filter.createdAt.$lte = new Date(query.to)
  }

  const [items, total] = await Promise.all([
    InventoryLog.find(filter)
      .populate('product', 'name slug')
      .populate('variant', 'sku attributes')
      .populate('performedBy', 'fullName role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    InventoryLog.countDocuments(filter),
  ])

  return { items, pagination: paginatedMeta(total, page, limit) }
}

export async function getInventoryReport(actor) {
  const match = {}
  if (!isAdmin(actor)) match.seller = actor._id

  const byType = await InventoryLog.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$transactionType',
        events: { $sum: 1 },
        netQuantityChanged: { $sum: '$quantityChanged' },
      },
    },
    { $project: { _id: 0, transactionType: '$_id', events: 1, netQuantityChanged: 1 } },
    { $sort: { transactionType: 1 } },
  ])

  return { byTransactionType: byType }
}
