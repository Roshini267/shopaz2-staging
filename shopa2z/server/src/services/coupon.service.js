import { Coupon } from '../models/Coupon.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId, paginatedMeta, parsePagination } from '../utils/slug.js'

export async function listActiveCoupons() {
  const now = new Date()
  const items = await Coupon.find({
    isActive: true,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
  })
    .sort({ createdAt: -1 })
    .limit(50)
  return {
    items: items
      .filter((c) => c.usageLimit === null || c.usedCount < c.usageLimit)
      .map((c) => c.toJSON()),
  }
}

export async function listAllCoupons(query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const [items, total] = await Promise.all([
    Coupon.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
    Coupon.countDocuments(),
  ])
  return { items: items.map((c) => c.toJSON()), pagination: paginatedMeta(total, page, limit) }
}

export async function validateCoupon(code, subtotalInput) {
  const cleanCode = String(code || '').trim().toUpperCase()
  const subtotal = Number(subtotalInput)
  if (!cleanCode) throw new ApiError(400, 'Coupon code is required')
  if (!Number.isFinite(subtotal) || subtotal < 0) throw new ApiError(400, 'Order subtotal must be a valid non-negative number')

  const coupon = await Coupon.findOne({ code: cleanCode })
  if (!coupon || !coupon.isActive) throw new ApiError(404, 'Coupon code is invalid or inactive')
  if (coupon.expiresAt && coupon.expiresAt <= new Date()) throw new ApiError(400, 'This coupon has expired')
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) throw new ApiError(400, 'Coupon usage limit has been reached')
  if (subtotal < coupon.minOrderAmount) {
    throw new ApiError(400, `Minimum order amount of ₹${coupon.minOrderAmount} required for this coupon`)
  }

  let discount = coupon.type === 'PERCENT' ? (subtotal * coupon.value) / 100 : coupon.value
  if (coupon.maxDiscount !== null && coupon.maxDiscount !== undefined) {
    discount = Math.min(discount, coupon.maxDiscount)
  }
  discount = Number(Math.min(discount, subtotal).toFixed(2))

  return {
    valid: true,
    code: coupon.code,
    discount,
    finalSubtotal: Number((subtotal - discount).toFixed(2)),
    coupon: coupon.toJSON(),
  }
}

export async function createCoupon(body, actor) {
  const code = String(body?.code || '').trim().toUpperCase()
  if (!code || !/^[A-Z0-9_-]{3,32}$/.test(code)) {
    throw new ApiError(400, 'Coupon code must be 3-32 uppercase alphanumeric characters')
  }
  const type = String(body?.type || '').toUpperCase()
  if (!['PERCENT', 'FLAT'].includes(type)) throw new ApiError(400, 'Coupon type must be PERCENT or FLAT')
  const value = Number(body?.value)
  if (!Number.isFinite(value) || value <= 0) throw new ApiError(400, 'Coupon value must be greater than 0')
  if (type === 'PERCENT' && value > 100) throw new ApiError(400, 'Percentage coupon cannot exceed 100')

  const coupon = await Coupon.create({
    code,
    description: String(body?.description || '').trim(),
    type,
    value,
    minOrderAmount: Math.max(0, Number(body?.minOrderAmount) || 0),
    maxDiscount: body?.maxDiscount !== undefined && body?.maxDiscount !== null && body?.maxDiscount !== '' ? Math.max(0, Number(body.maxDiscount)) : null,
    usageLimit: body?.usageLimit ? Math.max(1, Math.floor(Number(body.usageLimit))) : null,
    expiresAt: body?.expiresAt ? new Date(body.expiresAt) : null,
    isActive: body?.isActive !== false,
    createdBy: actor._id,
  })
  return coupon.toJSON()
}

export async function updateCoupon(id, body) {
  const cid = ensureObjectId(id, 'couponId')
  const coupon = await Coupon.findById(cid)
  if (!coupon) throw new ApiError(404, 'Coupon not found')
  if (body.description !== undefined) coupon.description = String(body.description).trim()
  if (body.isActive !== undefined) coupon.isActive = Boolean(body.isActive)
  if (body.minOrderAmount !== undefined) coupon.minOrderAmount = Math.max(0, Number(body.minOrderAmount) || 0)
  if (body.maxDiscount !== undefined) coupon.maxDiscount = body.maxDiscount === null || body.maxDiscount === '' ? null : Math.max(0, Number(body.maxDiscount))
  if (body.usageLimit !== undefined) coupon.usageLimit = body.usageLimit === null || body.usageLimit === '' ? null : Math.max(1, Math.floor(Number(body.usageLimit)))
  if (body.expiresAt !== undefined) coupon.expiresAt = body.expiresAt ? new Date(body.expiresAt) : null
  await coupon.save()
  return coupon.toJSON()
}

export async function deleteCoupon(id) {
  const cid = ensureObjectId(id, 'couponId')
  const deleted = await Coupon.findByIdAndDelete(cid)
  if (!deleted) throw new ApiError(404, 'Coupon not found')
  return { deleted: true, id: cid.toString() }
}
