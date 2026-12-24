import crypto from 'node:crypto'
import {
  APPROVAL_STATUS,
  DEMO_PAYMENT_METHODS,
  FREE_DELIVERY_THRESHOLD,
  ORDER_STATUS,
  ORDER_TRANSITIONS,
  PAYMENT_STATUS,
  STANDARD_DELIVERY_CHARGE,
} from '../constants/commerce.js'
import { ADMIN_ROLES, ROLES } from '../constants/roles.js'
import { Cart } from '../models/Cart.js'
import { Coupon } from '../models/Coupon.js'
import { Order } from '../models/Order.js'
import { Product } from '../models/Product.js'
import { ProductVariant } from '../models/ProductVariant.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId, paginatedMeta, parsePagination } from '../utils/slug.js'
import { validateCoupon } from './coupon.service.js'
import { fulfillReservedStock, releaseVariantSafe, reserveVariantStock } from './orderStockHelpers.js'

const isAdmin = (user) => Boolean(user && ADMIN_ROLES.includes(user.role))

function makeOrderNumber() {
  const d = new Date().toISOString().slice(0, 10).replaceAll('-', '')
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase()
  return `EZ-${d}-${rand}`
}

function validateAddress(addr) {
  if (!addr || typeof addr !== 'object') throw new ApiError(400, 'Delivery address is required')
  const required = ['name', 'phone', 'line', 'city', 'state', 'pincode']
  for (const field of required) {
    if (!String(addr[field] ?? '').trim()) {
      throw new ApiError(400, `Delivery address ${field} is required`)
    }
  }
  return {
    label: String(addr.label ?? 'Home').trim(),
    name: String(addr.name).trim(),
    phone: String(addr.phone).trim(),
    line: String(addr.line).trim(),
    city: String(addr.city).trim(),
    state: String(addr.state).trim(),
    pincode: String(addr.pincode).trim(),
  }
}

/**
 * Places order(s) split by seller.
 * - Never trusts prices from the client.
 * - Supports Idempotency-Key to prevent duplicate orders.
 * - Atomically reserves stock per variant with compensating rollback on failure.
 * - Uses clearly labeled DEMO payment status (no real payment gateway connected).
 */
export async function placeOrder({ user, body = {}, idempotencyKeyHeader }) {
  const rawKey = String(idempotencyKeyHeader || body.idempotencyKey || '').trim() || undefined
  if (rawKey) {
    const existing = await Order.find({ customer: user._id, idempotencyKey: rawKey })
    if (existing.length > 0) {
      return { orders: existing.map((o) => o.toJSON()), idempotentReplay: true }
    }
  }

  const deliveryAddress = validateAddress(body.deliveryAddress)
  const paymentMethod = DEMO_PAYMENT_METHODS.includes(body.paymentMethod) ? body.paymentMethod : 'DEMO_UPI'
  const clearFromCart = !Array.isArray(body.items) || body.items.length === 0

  let requestedLines
  if (clearFromCart) {
    const cart = await Cart.findOne({ user: user._id })
    if (!cart || !cart.items.length) {
      throw new ApiError(400, 'Your cart is empty')
    }
    requestedLines = cart.items.map((i) => ({
      productId: i.product.toString(),
      variantId: i.variant.toString(),
      quantity: i.quantity,
    }))
  } else {
    requestedLines = body.items.map((i) => ({
      productId: i.productId ?? i.product,
      variantId: i.variantId ?? i.variant,
      quantity: Number(i.quantity),
    }))
  }

  // Resolve authoritative prices, active flags, and seller ownership from DB
  const resolved = []
  for (const line of requestedLines) {
    const pid = ensureObjectId(line.productId, 'productId')
    const vid = ensureObjectId(line.variantId, 'variantId')
    const qty = Number(line.quantity)
    if (!Number.isInteger(qty) || qty < 1) {
      throw new ApiError(400, 'Order item quantity must be a positive whole number')
    }
    const [product, variant] = await Promise.all([
      Product.findById(pid),
      ProductVariant.findOne({ _id: vid, product: pid }),
    ])
    if (!product || !product.isActive || product.approvalStatus !== APPROVAL_STATUS.APPROVED) {
      throw new ApiError(409, 'One or more products in your order are no longer available')
    }
    if (!variant || !variant.isActive) {
      throw new ApiError(409, 'One or more variants in your order are no longer available')
    }
    const unitPrice = variant.discountPrice !== null && variant.discountPrice !== undefined
      ? variant.discountPrice
      : variant.price
    resolved.push({ product, variant, quantity: qty, unitPrice })
  }

  // Group by seller
  const sellerMap = new Map()
  for (const entry of resolved) {
    const sid = entry.product.seller.toString()
    if (!sellerMap.has(sid)) sellerMap.set(sid, [])
    sellerMap.get(sid).push(entry)
  }

  // Authoritative server-side coupon validation & proportional seller split.
  // Never trusts client discount, price, subtotal, or totalAmount fields.
  const grandSubtotal = resolved.reduce((s, e) => s + e.unitPrice * e.quantity, 0)
  const rawCouponCode = String(body.couponCode || '').trim().toUpperCase() || null
  let verifiedCoupon = null
  let totalDiscount = 0
  let couponIncremented = false

  if (rawCouponCode) {
    const check = await validateCoupon(rawCouponCode, grandSubtotal)
    verifiedCoupon = check.code
    totalDiscount = check.discount
  }

  const groupId = `GRP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
  const reserved = [] // rollback stack
  const createdOrders = []

  try {
    if (verifiedCoupon) {
      const incRes = await Coupon.findOneAndUpdate(
        {
          code: verifiedCoupon,
          isActive: true,
          $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
          $and: [
            {
              $or: [
                { usageLimit: null },
                { $expr: { $lt: ['$usedCount', '$usageLimit'] } },
              ],
            },
          ],
        },
        { $inc: { usedCount: 1 } },
        { returnDocument: 'after' },
      )
      if (!incRes) {
        throw new ApiError(409, 'Coupon is no longer available or usage limit has been reached')
      }
      couponIncremented = true
    }

    const sellerEntries = [...sellerMap.entries()]
    let remainingDiscount = totalDiscount

    for (let idx = 0; idx < sellerEntries.length; idx++) {
      const [sellerId, entries] = sellerEntries[idx]
      const orderNumber = makeOrderNumber()
      for (const e of entries) {
        const ok = await reserveVariantStock({
          variantId: e.variant._id,
          quantity: e.quantity,
          orderNumber,
          actorId: user._id,
        })
        if (!ok) {
          throw new ApiError(
            409,
            `Insufficient stock for ${e.product.name} (SKU: ${e.variant.sku})`,
          )
        }
        reserved.push({ variantId: e.variant._id, quantity: e.quantity, orderNumber })
      }

      const items = entries.map((e) => ({
        product: e.product._id,
        variant: e.variant._id,
        sku: e.variant.sku,
        name: e.product.name,
        image: e.product.images?.[0] || '',
        attributes: e.variant.attributes || {},
        unitPrice: e.unitPrice,
        mrp: e.variant.price,
        quantity: e.quantity,
        lineTotal: e.unitPrice * e.quantity,
      }))
      const subtotal = items.reduce((s, i) => s + i.lineTotal, 0)
      const deliveryCharge = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_CHARGE
      const isLast = idx === sellerEntries.length - 1
      const rawShare = grandSubtotal > 0
        ? (isLast ? remainingDiscount : Math.round((totalDiscount * subtotal) / grandSubtotal))
        : 0
      const discount = Math.min(subtotal, Math.max(0, Number(rawShare.toFixed(2))))
      remainingDiscount = Number(Math.max(0, remainingDiscount - discount).toFixed(2))
      const totalAmount = Number(Math.max(0, subtotal - discount + deliveryCharge).toFixed(2))

      const order = await Order.create({
        orderNumber,
        idempotencyKey: rawKey,
        groupId,
        customer: user._id,
        seller: sellerId,
        items,
        deliveryAddress,
        subtotal,
        discount,
        deliveryCharge,
        totalAmount,
        paymentStatus: PAYMENT_STATUS.DEMO_PAID,
        paymentMethod,
        paymentRef: `DEMO-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        isDemoPayment: true,
        orderStatus: ORDER_STATUS.PENDING,
        statusHistory: [{ status: ORDER_STATUS.PENDING, by: user._id, note: verifiedCoupon ? `Order placed (demo payment, coupon ${verifiedCoupon})` : 'Order placed (demo payment)' }],
      })
      createdOrders.push(order)
    }

    if (clearFromCart) {
      await Cart.findOneAndUpdate({ user: user._id }, { $set: { items: [] } })
    }

    return { orders: createdOrders.map((o) => o.toJSON()), idempotentReplay: false }
  } catch (err) {
    // Compensating rollback for coupon usage and reserved stock before rethrowing
    if (couponIncremented && verifiedCoupon) {
      await Coupon.updateOne({ code: verifiedCoupon, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } }).catch(() => {})
    }
    for (const r of reserved.reverse()) {
      await releaseVariantSafe({
        variantId: r.variantId,
        quantity: r.quantity,
        orderNumber: r.orderNumber,
        actorId: user._id,
        reason: 'Rollback after order creation failure',
      })
    }
    if (createdOrders.length) {
      await Order.deleteMany({ _id: { $in: createdOrders.map((o) => o._id) } })
    }
    // Graceful duplicate idempotency race fallback
    if (err.code === 11000 && rawKey) {
      const existing = await Order.find({ customer: user._id, idempotencyKey: rawKey })
      if (existing.length > 0) {
        return { orders: existing.map((o) => o.toJSON()), idempotentReplay: true }
      }
    }
    throw err
  }
}

export async function listOrders(actor, query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const filter = {}

  if (isAdmin(actor)) {
    if (query.customer) filter.customer = ensureObjectId(query.customer, 'customer')
    if (query.seller) filter.seller = ensureObjectId(query.seller, 'seller')
  } else if (actor.role === ROLES.SELLER || actor.role === ROLES.FARMER) {
    filter.seller = actor._id
  } else if (actor.role === ROLES.DELIVERY_PARTNER) {
    filter.deliveryPartner = actor._id
  } else {
    filter.customer = actor._id
  }

  if (query.status) filter.orderStatus = query.status

  const [items, total] = await Promise.all([
    Order.find(filter)
      .populate('customer', 'fullName email phone')
      .populate('seller', 'fullName business')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ])

  return {
    items: items.map((o) => o.toJSON()),
    pagination: paginatedMeta(total, page, limit),
  }
}

export async function getOrderById(id, actor) {
  const oid = ensureObjectId(id, 'orderId')
  const order = await Order.findById(oid)
    .populate('customer', 'fullName email phone')
    .populate('seller', 'fullName business')
    .populate('deliveryPartner', 'fullName phone')
  if (!order) throw new ApiError(404, 'Order not found')

  const uid = actor._id.toString()
  const allowed =
    isAdmin(actor) ||
    order.customer._id.toString() === uid ||
    order.seller._id.toString() === uid ||
    (order.deliveryPartner && order.deliveryPartner._id.toString() === uid)
  if (!allowed) throw new ApiError(403, 'You do not have permission to view this order')

  return order.toJSON()
}

export async function transitionOrderStatus({ orderId, nextStatus, actor, note = '' }) {
  const oid = ensureObjectId(orderId, 'orderId')
  const order = await Order.findById(oid)
  if (!order) throw new ApiError(404, 'Order not found')

  const uid = actor._id.toString()
  const related =
    isAdmin(actor) ||
    order.customer.toString() === uid ||
    order.seller.toString() === uid ||
    (order.deliveryPartner && order.deliveryPartner.toString() === uid)
  if (!related) throw new ApiError(403, 'You do not have permission to update this order')

  const allowedTargets = ORDER_TRANSITIONS[order.orderStatus] || {}
  const permittedRoles = allowedTargets[nextStatus]
  if (!permittedRoles) {
    throw new ApiError(400, `Cannot transition order from ${order.orderStatus} to ${nextStatus}`)
  }
  if (!permittedRoles.includes(actor.role)) {
    throw new ApiError(403, `Role ${actor.role} cannot transition order to ${nextStatus}`)
  }

  // Handle stock restoration on cancellation
  if (nextStatus === ORDER_STATUS.CANCELLED) {
    for (const item of order.items) {
      await releaseVariantSafe({
        variantId: item.variant,
        quantity: item.quantity,
        orderNumber: order.orderNumber,
        actorId: actor._id,
        reason: note || `Order ${order.orderNumber} cancelled`,
      })
    }
    if (order.paymentStatus === PAYMENT_STATUS.DEMO_PAID) {
      order.paymentStatus = PAYMENT_STATUS.REFUNDED
    }
  }

  // Handle final stock deduction & popularity increment on delivery
  if (nextStatus === ORDER_STATUS.DELIVERED) {
    for (const item of order.items) {
      await fulfillReservedStock({
        variantId: item.variant,
        quantity: item.quantity,
        orderNumber: order.orderNumber,
        actorId: actor._id,
      })
      await Product.findByIdAndUpdate(item.product, { $inc: { popularity: item.quantity } })
    }
  }

  order.orderStatus = nextStatus
  order.statusHistory.push({ status: nextStatus, by: actor._id, note: String(note || '') })
  await order.save()

  return order.toJSON()
}

export async function cancelOrder(orderId, actor, reason = '') {
  return transitionOrderStatus({
    orderId,
    nextStatus: ORDER_STATUS.CANCELLED,
    actor,
    note: reason || 'Cancelled by user',
  })
}
