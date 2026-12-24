import { APPROVAL_STATUS, INVENTORY_TX } from '../constants/commerce.js'
import { ADMIN_ROLES } from '../constants/roles.js'
import { Category } from '../models/Category.js'
import { Product } from '../models/Product.js'
import { ProductVariant } from '../models/ProductVariant.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId, escapeRegex, paginatedMeta, parsePagination, slugify } from '../utils/slug.js'
import { recordInventoryLog } from './inventory.service.js'

const isAdmin = (user) => Boolean(user && ADMIN_ROLES.includes(user.role))

function shapeVariantLean(v) {
  const availableStock = Math.max(0, (v.stockQuantity || 0) - (v.reservedQuantity || 0))
  const effectivePrice = v.discountPrice !== null && v.discountPrice !== undefined
    ? v.discountPrice
    : v.price
  const stockState = availableStock <= 0
    ? 'OUT_OF_STOCK'
    : availableStock <= (v.reorderPoint ?? 0)
      ? 'LOW_STOCK'
      : 'IN_STOCK'
  const id = v._id.toString()
  return {
    ...v,
    id,
    availableStock,
    effectivePrice,
    stockState,
  }
}

function shapeProductLean(p, variants) {
  const id = p._id.toString()
  const category = p.category && typeof p.category === 'object' && p.category._id
    ? { ...p.category, id: p.category._id.toString() }
    : p.category
  const seller = p.seller && typeof p.seller === 'object' && p.seller._id
    ? { ...p.seller, id: p.seller._id.toString() }
    : p.seller
  return {
    ...p,
    id,
    category,
    seller,
    variants,
  }
}

function assertProductOwner(product, actor) {
  if (isAdmin(actor)) return
  if (product.seller.toString() !== actor._id.toString()) {
    throw new ApiError(403, 'You can only manage your own products')
  }
}

async function generateUniqueSlug(base) {
  const clean = slugify(base) || 'product'
  let candidate = clean
  let counter = 1
  while (await Product.exists({ slug: candidate })) {
    counter += 1
    candidate = `${clean}-${counter}`
  }
  return candidate
}

const SORT_MAP = {
  newest: { createdAt: -1 },
  price_asc: { basePrice: 1 },
  price_desc: { basePrice: -1 },
  rating_desc: { rating: -1, reviewsCount: -1 },
  popular: { popularity: -1, rating: -1 },
}

export async function listProducts(query = {}, actor = null) {
  const { page, limit, skip } = parsePagination(query)
  const filter = {}

  if (query.mine === 'true' && actor) {
    filter.seller = actor._id
  } else if (isAdmin(actor)) {
    if (query.approvalStatus) filter.approvalStatus = query.approvalStatus
    if (query.isActive !== undefined) filter.isActive = query.isActive === 'true'
    if (query.seller) filter.seller = ensureObjectId(query.seller, 'seller')
  } else {
    // Public / customer view strictly returns active + approved products only
    filter.isActive = true
    filter.approvalStatus = APPROVAL_STATUS.APPROVED
    if (query.seller) filter.seller = ensureObjectId(query.seller, 'seller')
  }

  if (query.category) {
    const rawCat = String(query.category).trim()
    if (/^[0-9a-fA-F]{24}$/.test(rawCat)) {
      filter.category = ensureObjectId(rawCat, 'category')
    } else {
      const cat = await Category.findOne({ slug: rawCat.toLowerCase() }).select('_id')
      if (!cat) return { items: [], pagination: paginatedMeta(0, page, limit) }
      filter.category = cat._id
    }
  }

  if (query.brand) {
    filter.brand = new RegExp(`^${escapeRegex(query.brand.trim())}$`, 'i')
  }

  if (query.kind && ['product', 'produce'].includes(String(query.kind).toLowerCase())) {
    filter.kind = String(query.kind).toLowerCase()
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const min = query.minPrice !== '' && query.minPrice !== undefined ? Number(query.minPrice) : null
    const max = query.maxPrice !== '' && query.maxPrice !== undefined ? Number(query.maxPrice) : null
    if (min !== null && (!Number.isFinite(min) || min < 0)) {
      throw new ApiError(400, 'minPrice must be a valid non-negative number')
    }
    if (max !== null && (!Number.isFinite(max) || max < 0)) {
      throw new ApiError(400, 'maxPrice must be a valid non-negative number')
    }
    const priceCond = {}
    if (min !== null) priceCond.$gte = min
    if (max !== null) priceCond.$lte = max
    if (Object.keys(priceCond).length) {
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { discountPrice: priceCond },
            { discountPrice: null, basePrice: priceCond },
          ],
        },
      ]
    }
  }

  if (query.search) {
    const re = new RegExp(escapeRegex(query.search.trim()), 'i')
    filter.$or = [{ name: re }, { brand: re }, { description: re }]
  }

  const sort = SORT_MAP[query.sort] || SORT_MAP.newest

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .populate('seller', 'fullName business')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ])

  const ids = products.map((p) => p._id)
  const variants = ids.length
    ? await ProductVariant.find({ product: { $in: ids }, isActive: true }).lean()
    : []
  const byProduct = new Map()
  for (const v of variants) {
    const key = v.product.toString()
    if (!byProduct.has(key)) byProduct.set(key, [])
    byProduct.get(key).push(shapeVariantLean(v))
  }

  const items = products.map((p) =>
    shapeProductLean(p, byProduct.get(p._id.toString()) || []),
  )

  return { items, pagination: paginatedMeta(total, page, limit) }
}

export async function getProductById(idOrSlug, actor = null) {
  let product
  if (/^[0-9a-fA-F]{24}$/.test(String(idOrSlug))) {
    product = await Product.findById(idOrSlug)
      .populate('category', 'name slug')
      .populate('seller', 'fullName business')
  } else {
    product = await Product.findOne({ slug: String(idOrSlug).toLowerCase() })
      .populate('category', 'name slug')
      .populate('seller', 'fullName business')
  }

  if (!product) throw new ApiError(404, 'Product not found')

  const ownerOrAdmin = actor && (isAdmin(actor) || product.seller._id.toString() === actor._id.toString())
  if (!ownerOrAdmin && (!product.isActive || product.approvalStatus !== APPROVAL_STATUS.APPROVED)) {
    throw new ApiError(404, 'Product not found')
  }

  const variantFilter = ownerOrAdmin ? { product: product._id } : { product: product._id, isActive: true }
  const variants = await ProductVariant.find(variantFilter).sort({ createdAt: 1 })

  return {
    ...product.toJSON(),
    variants: variants.map((v) => v.toJSON()),
  }
}

export async function createProduct(body = {}, actor) {
  const categoryId = ensureObjectId(body.category, 'category')
  const category = await Category.findById(categoryId)
  if (!category || !category.isActive) {
    throw new ApiError(404, 'Selected category does not exist or is inactive')
  }

  const basePrice = Number(body.basePrice)
  if (!Number.isFinite(basePrice) || basePrice < 0) {
    throw new ApiError(400, 'basePrice must be a valid non-negative number')
  }
  const discountPrice = body.discountPrice !== undefined && body.discountPrice !== null && body.discountPrice !== ''
    ? Number(body.discountPrice)
    : null
  if (discountPrice !== null && (!Number.isFinite(discountPrice) || discountPrice < 0 || discountPrice > basePrice)) {
    throw new ApiError(400, 'discountPrice must be between 0 and basePrice')
  }

  const sellerId = isAdmin(actor) && body.seller ? ensureObjectId(body.seller, 'seller') : actor._id
  const slug = body.slug ? slugify(body.slug) : await generateUniqueSlug(body.name)
  if (body.slug && (await Product.exists({ slug }))) {
    throw new ApiError(409, `A product with slug "${slug}" already exists`)
  }

  const approvalStatus = isAdmin(actor) && body.approvalStatus
    ? body.approvalStatus
    : APPROVAL_STATUS.PENDING

  const product = await Product.create({
    name: String(body.name ?? '').trim(),
    slug,
    description: String(body.description ?? '').trim(),
    brand: String(body.brand ?? 'Generic').trim(),
    category: categoryId,
    seller: sellerId,
    images: Array.isArray(body.images) ? body.images.map(String) : [],
    specifications: body.specifications && typeof body.specifications === 'object' ? body.specifications : {},
    basePrice,
    discountPrice,
    kind: body.kind === 'produce' ? 'produce' : 'product',
    unit: body.unit ? String(body.unit).trim() : 'piece',
    isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    approvalStatus,
  })

  return product.toJSON()
}

export async function updateProduct(id, body = {}, actor) {
  const oid = ensureObjectId(id, 'productId')
  const product = await Product.findById(oid)
  if (!product) throw new ApiError(404, 'Product not found')
  assertProductOwner(product, actor)

  if (body.category !== undefined) {
    const cid = ensureObjectId(body.category, 'category')
    const cat = await Category.findById(cid)
    if (!cat || !cat.isActive) throw new ApiError(404, 'Category not found or inactive')
    product.category = cid
  }
  if (body.name !== undefined) product.name = String(body.name).trim()
  if (body.slug !== undefined) {
    const slug = slugify(body.slug)
    if (!slug) throw new ApiError(400, 'Invalid product slug')
    if (await Product.exists({ slug, _id: { $ne: oid } })) {
      throw new ApiError(409, `A product with slug "${slug}" already exists`)
    }
    product.slug = slug
  }
  if (body.description !== undefined) product.description = String(body.description).trim()
  if (body.brand !== undefined) product.brand = String(body.brand).trim()
  if (body.images !== undefined && Array.isArray(body.images)) product.images = body.images.map(String)
  if (body.specifications !== undefined && typeof body.specifications === 'object') {
    product.specifications = body.specifications
  }
  if (body.basePrice !== undefined) product.basePrice = Number(body.basePrice)
  if (body.discountPrice !== undefined) {
    product.discountPrice = body.discountPrice === null || body.discountPrice === '' ? null : Number(body.discountPrice)
  }
  if (body.unit !== undefined) product.unit = String(body.unit).trim()
  if (body.isActive !== undefined) product.isActive = Boolean(body.isActive)

  // Only admins may change approvalStatus
  if (body.approvalStatus !== undefined) {
    if (!isAdmin(actor)) {
      throw new ApiError(403, 'Only administrators can change product approval status')
    }
    product.approvalStatus = body.approvalStatus
  }

  await product.save()
  return product.toJSON()
}

export async function setProductApproval(id, approvalStatus) {
  const oid = ensureObjectId(id, 'productId')
  if (![APPROVAL_STATUS.APPROVED, APPROVAL_STATUS.REJECTED, APPROVAL_STATUS.PENDING].includes(approvalStatus)) {
    throw new ApiError(400, 'Invalid approval status')
  }
  const product = await Product.findByIdAndUpdate(
    oid,
    { $set: { approvalStatus } },
    { returnDocument: 'after', runValidators: true },
  )
  if (!product) throw new ApiError(404, 'Product not found')
  return product.toJSON()
}

export async function deleteProduct(id, actor) {
  const oid = ensureObjectId(id, 'productId')
  const product = await Product.findById(oid)
  if (!product) throw new ApiError(404, 'Product not found')
  assertProductOwner(product, actor)

  product.isActive = false
  await product.save()
  return { deactivated: true, id: oid.toString() }
}

// ---------- Variants & SKU Management ----------

export async function listVariants(productId, actor = null) {
  const pid = ensureObjectId(productId, 'productId')
  const product = await Product.findById(pid)
  if (!product) throw new ApiError(404, 'Product not found')
  const ownerOrAdmin = actor && (isAdmin(actor) || product.seller.toString() === actor._id.toString())
  const filter = ownerOrAdmin ? { product: pid } : { product: pid, isActive: true }
  const rows = await ProductVariant.find(filter).sort({ createdAt: 1 })
  return rows.map((v) => v.toJSON())
}

export async function createVariant(productId, body = {}, actor) {
  const pid = ensureObjectId(productId, 'productId')
  const product = await Product.findById(pid)
  if (!product) throw new ApiError(404, 'Product not found')
  assertProductOwner(product, actor)

  const sku = String(body.sku ?? '').trim().toUpperCase()
  if (!sku) throw new ApiError(400, 'SKU is required')
  if (await ProductVariant.exists({ sku })) {
    throw new ApiError(409, `SKU "${sku}" is already in use`)
  }

  const stockQuantity = body.stockQuantity !== undefined ? Number(body.stockQuantity) : 0
  if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
    throw new ApiError(400, 'stockQuantity must be a non-negative whole number')
  }

  const variant = await ProductVariant.create({
    product: pid,
    sku,
    attributes: body.attributes && typeof body.attributes === 'object' ? body.attributes : {},
    price: Number(body.price),
    discountPrice: body.discountPrice !== undefined && body.discountPrice !== null && body.discountPrice !== ''
      ? Number(body.discountPrice)
      : null,
    stockQuantity,
    reservedQuantity: 0,
    reorderPoint: body.reorderPoint !== undefined ? Number(body.reorderPoint) : 10,
    isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
  })

  if (stockQuantity > 0) {
    await recordInventoryLog({
      productId: pid,
      variantId: variant._id,
      sellerId: product.seller,
      transactionType: INVENTORY_TX.PURCHASE,
      quantityChanged: stockQuantity,
      previousStock: 0,
      newStock: stockQuantity,
      previousReserved: 0,
      newReserved: 0,
      referenceType: 'INITIAL_STOCK',
      referenceId: sku,
      reason: 'Initial stock on variant creation',
      performedBy: actor._id,
    })
  }

  return variant.toJSON()
}

export async function updateVariant(productId, variantId, body = {}, actor) {
  const pid = ensureObjectId(productId, 'productId')
  const vid = ensureObjectId(variantId, 'variantId')
  const product = await Product.findById(pid)
  if (!product) throw new ApiError(404, 'Product not found')
  assertProductOwner(product, actor)

  const variant = await ProductVariant.findOne({ _id: vid, product: pid })
  if (!variant) throw new ApiError(404, 'Variant not found')

  // Guardrail: stock mutations must go through /api/v1/inventory so every change is logged.
  if (body.stockQuantity !== undefined || body.reservedQuantity !== undefined) {
    throw new ApiError(400, 'Use /api/v1/inventory endpoints to update stock quantities so movements are logged')
  }

  if (body.sku !== undefined) {
    const sku = String(body.sku).trim().toUpperCase()
    if (!sku) throw new ApiError(400, 'SKU cannot be empty')
    if (await ProductVariant.exists({ sku, _id: { $ne: vid } })) {
      throw new ApiError(409, `SKU "${sku}" is already in use`)
    }
    variant.sku = sku
  }
  if (body.attributes !== undefined && typeof body.attributes === 'object') {
    variant.attributes = body.attributes
  }
  if (body.price !== undefined) variant.price = Number(body.price)
  if (body.discountPrice !== undefined) {
    variant.discountPrice = body.discountPrice === null || body.discountPrice === '' ? null : Number(body.discountPrice)
  }
  if (body.reorderPoint !== undefined) variant.reorderPoint = Number(body.reorderPoint)
  if (body.isActive !== undefined) variant.isActive = Boolean(body.isActive)

  await variant.save()
  return variant.toJSON()
}

export async function deleteVariant(productId, variantId, actor) {
  const pid = ensureObjectId(productId, 'productId')
  const vid = ensureObjectId(variantId, 'variantId')
  const product = await Product.findById(pid)
  if (!product) throw new ApiError(404, 'Product not found')
  assertProductOwner(product, actor)

  const variant = await ProductVariant.findOne({ _id: vid, product: pid })
  if (!variant) throw new ApiError(404, 'Variant not found')

  variant.isActive = false
  await variant.save()
  return { deactivated: true, id: vid.toString() }
}
