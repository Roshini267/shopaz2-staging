import { ADMIN_ROLES } from '../constants/roles.js'
import { ORDER_STATUS } from '../constants/commerce.js'
import { Order } from '../models/Order.js'
import { Product } from '../models/Product.js'
import { Review } from '../models/Review.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId, paginatedMeta, parsePagination } from '../utils/slug.js'

async function recomputeProductRating(productId) {
  const pid = ensureObjectId(productId, 'productId')
  const [agg] = await Review.aggregate([
    { $match: { product: pid } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ])
  const rating = agg ? Number(agg.avg.toFixed(1)) : 0
  const reviewsCount = agg ? agg.count : 0
  await Product.findByIdAndUpdate(pid, { $set: { rating, reviewsCount } })
  return { rating, reviewsCount }
}

export async function listProductReviews(productId, query = {}) {
  const pid = ensureObjectId(productId, 'productId')
  const { page, limit, skip } = parsePagination(query)
  const [items, total] = await Promise.all([
    Review.find({ product: pid })
      .populate('user', 'fullName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments({ product: pid }),
  ])
  return {
    items: items.map((r) => ({
      ...r.toJSON(),
      userName: r.user?.fullName || 'ShopEZ Customer',
    })),
    pagination: paginatedMeta(total, page, limit),
  }
}

export async function createOrUpdateReview(productId, body, user) {
  const pid = ensureObjectId(productId, 'productId')
  const product = await Product.findById(pid)
  if (!product) throw new ApiError(404, 'Product not found')

  const rating = Number(body?.rating)
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ApiError(400, 'Rating must be a whole number between 1 and 5')
  }
  const title = String(body?.title || '').trim().slice(0, 120)
  const comment = String(body?.comment || '').trim().slice(0, 1500)

  const delivered = await Order.exists({
    customer: user._id,
    orderStatus: ORDER_STATUS.DELIVERED,
    'items.product': pid,
  })

  const review = await Review.findOneAndUpdate(
    { product: pid, user: user._id },
    {
      $set: {
        rating,
        title,
        comment,
        isVerifiedPurchase: Boolean(delivered),
      },
    },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
  )

  const summary = await recomputeProductRating(pid)
  return {
    review: { ...review.toJSON(), userName: user.fullName || 'ShopEZ Customer' },
    summary,
  }
}

export async function deleteReview(productId, reviewId, user) {
  const pid = ensureObjectId(productId, 'productId')
  const rid = ensureObjectId(reviewId, 'reviewId')
  const review = await Review.findOne({ _id: rid, product: pid })
  if (!review) throw new ApiError(404, 'Review not found')

  const isAdmin = ADMIN_ROLES.includes(user.role)
  if (!isAdmin && review.user.toString() !== user._id.toString()) {
    throw new ApiError(403, 'You can only delete your own review')
  }
  await review.deleteOne()
  const summary = await recomputeProductRating(pid)
  return { deleted: true, id: rid.toString(), summary }
}
