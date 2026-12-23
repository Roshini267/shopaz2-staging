import { Product } from '../models/Product.js'
import { Wishlist } from '../models/Wishlist.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId } from '../utils/slug.js'

export async function getWishlist(userId) {
  const wl = await Wishlist.findOne({ user: userId }).populate({
    path: 'products',
    select: 'name slug brand images basePrice discountPrice rating reviewsCount isActive approvalStatus',
  })
  return {
    products: (wl?.products || []).filter(Boolean).map((p) => p.toJSON()),
  }
}

export async function addToWishlist(userId, productId) {
  const pid = ensureObjectId(productId, 'productId')
  const exists = await Product.exists({ _id: pid })
  if (!exists) throw new ApiError(404, 'Product not found')

  await Wishlist.findOneAndUpdate(
    { user: userId },
    { $addToSet: { products: pid } },
    { upsert: true, returnDocument: 'after' },
  )
  return getWishlist(userId)
}

export async function removeFromWishlist(userId, productId) {
  const pid = ensureObjectId(productId, 'productId')
  await Wishlist.findOneAndUpdate(
    { user: userId },
    { $pull: { products: pid } },
  )
  return getWishlist(userId)
}

export async function clearWishlist(userId) {
  await Wishlist.findOneAndUpdate({ user: userId }, { $set: { products: [] } })
  return { products: [] }
}

export async function isWishlisted(userId, productId) {
  const pid = ensureObjectId(productId, 'productId')
  const found = await Wishlist.exists({ user: userId, products: pid })
  return { wishlisted: Boolean(found) }
}
