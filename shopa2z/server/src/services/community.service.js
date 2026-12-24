import { CommunityPurchase } from '../models/CommunityPurchase.js'
import { Product } from '../models/Product.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId, paginatedMeta, parsePagination } from '../utils/slug.js'

export async function listCommunityPurchases(query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const filter = {}
  if (query.status) filter.status = String(query.status).toUpperCase()
  const [items, total] = await Promise.all([
    CommunityPurchase.find(filter)
      .populate('product', 'name slug images basePrice discountPrice')
      .populate('createdBy', 'fullName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    CommunityPurchase.countDocuments(filter),
  ])
  return { items: items.map((c) => c.toJSON()), pagination: paginatedMeta(total, page, limit) }
}

export async function createCommunityPurchase(body, user) {
  const pid = ensureObjectId(body?.productId, 'productId')
  const product = await Product.findById(pid)
  if (!product || !product.isActive) throw new ApiError(404, 'Product not found or inactive')

  const regularPrice = Number(product.discountPrice ?? product.basePrice)
  const groupPrice = Number(body?.groupPrice)
  const targetParticipants = Math.floor(Number(body?.targetParticipants))
  const expiresAt = new Date(body?.expiresAt)

  if (!Number.isFinite(groupPrice) || groupPrice <= 0 || groupPrice >= regularPrice) {
    throw new ApiError(400, 'Group price must be positive and lower than the current product price')
  }
  if (!Number.isInteger(targetParticipants) || targetParticipants < 2 || targetParticipants > 500) {
    throw new ApiError(400, 'Target participants must be between 2 and 500')
  }
  if (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date()) {
    throw new ApiError(400, 'Expiry date must be in the future')
  }

  const deal = await CommunityPurchase.create({
    product: product._id,
    createdBy: user._id,
    title: String(body?.title || `${product.name} Group Buy`).trim().slice(0, 160),
    description: String(body?.description || '').trim().slice(0, 600),
    regularPrice,
    groupPrice,
    targetParticipants,
    participants: [{ user: user._id, quantity: Math.max(1, Math.floor(Number(body?.quantity) || 1)) }],
    status: 'OPEN',
    expiresAt,
  })
  return deal.toJSON()
}

export async function joinCommunityPurchase(id, body, user) {
  const cid = ensureObjectId(id, 'communityPurchaseId')
  const quantity = Math.floor(Number(body?.quantity ?? 1))
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
    throw new ApiError(400, 'Quantity must be a whole number between 1 and 50')
  }

  const existing = await CommunityPurchase.findById(cid)
  if (!existing) throw new ApiError(404, 'Group purchase not found')
  if (existing.status !== 'OPEN') throw new ApiError(409, 'This group purchase is no longer open')
  if (existing.expiresAt <= new Date()) {
    existing.status = 'CANCELLED'
    await existing.save()
    throw new ApiError(409, 'This group purchase has expired')
  }

  const updated = await CommunityPurchase.findOneAndUpdate(
    {
      _id: cid,
      status: 'OPEN',
      'participants.user': { $ne: user._id },
    },
    { $push: { participants: { user: user._id, quantity, joinedAt: new Date() } } },
    { returnDocument: 'after' },
  )

  if (!updated) throw new ApiError(409, 'You have already joined this group purchase')

  if (updated.participants.length >= updated.targetParticipants) {
    updated.status = 'LOCKED'
    await updated.save()
  }
  return updated.toJSON()
}
