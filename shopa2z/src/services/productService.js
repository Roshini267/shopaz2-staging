import { categoryName } from '@/data/categories'
import { adaptProduct, emitLiveChange, unwrapList } from './adapters'
import { ApiError, USE_MOCK, call, http } from './apiClient'
import { db, now } from './mockDb'
import { createResource } from './resource'

const resource = createResource('products', 'PRD')

export const searchText = (p) => `${p.name} ${p.brand} ${categoryName(p.category)} ${p.sellerName} ${p.variety ?? ''} ${p.sub ?? ''}`.toLowerCase()

export const productService = {
  list: async (params) => {
    if (USE_MOCK) return resource.list(params)
    const { sellerId, ...rest } = params ?? {}
    const query = sellerId && !rest.seller ? { ...rest, seller: sellerId } : rest
    const res = await http('/products', { params: query })
    return unwrapList(res).map(adaptProduct)
  },
  get: async (id) => {
    if (USE_MOCK) return resource.get(id)
    const res = await http(`/products/${id}`)
    return adaptProduct(res.product ?? res)
  },
  listLive: (params) => productService.list({ ...params, ...(USE_MOCK ? { status: 'Live' } : {}) }),
  create: async (body) => {
    if (USE_MOCK) return resource.create({ rating: 0, reviews: 0, createdAt: now(), ...body })
    const res = await http('/products', { method: 'POST', body })
    emitLiveChange('products')
    return adaptProduct(res.product ?? res)
  },
  update: async (id, body) => {
    if (USE_MOCK) return resource.update(id, body)
    const { status, ...rest } = body ?? {}
    const payload = { ...rest }
    if (status === 'Paused' && payload.isActive === undefined) payload.isActive = false
    if (status === 'Live' && payload.isActive === undefined) payload.isActive = true
    const res = await http(`/products/${id}`, { method: 'PATCH', body: payload })
    emitLiveChange('products')
    return adaptProduct(res.product ?? res)
  },
  setApproval: async (id, approvalStatus) => {
    if (USE_MOCK) {
      const statusMap = { APPROVED: 'Live', REJECTED: 'Rejected', PENDING: 'Pending' }
      return resource.update(id, { status: statusMap[approvalStatus] ?? 'Pending' })
    }
    const res = await http(`/products/${id}/approval`, { method: 'PATCH', body: { approvalStatus } })
    emitLiveChange('products')
    return adaptProduct(res.product ?? res)
  },
  updateListing: async (product, { price, mrp, stock, reason = 'Seller stock manager update' }) => {
    if (USE_MOCK) {
      return resource.update(product.id, { price, mrp, stock })
    }
    const selling = Number(price)
    const basePrice = Number(mrp)
    const targetStock = Number(stock)
    if (!Number.isFinite(selling) || selling < 0 || !Number.isFinite(basePrice) || basePrice < 0) {
      throw new ApiError('Prices must be valid non-negative numbers.', 400)
    }
    if (selling > basePrice) {
      throw new ApiError('Original price (MRP) cannot be below selling price.', 400)
    }
    if (!Number.isInteger(targetStock) || targetStock < 0) {
      throw new ApiError('Stock must be a non-negative whole number.', 400)
    }

    const discountPrice = selling < basePrice ? selling : null
    const variant = Array.isArray(product.variants) && product.variants.length > 0 ? product.variants[0] : null
    const currentStock = variant ? Number(variant.stockQuantity ?? 0) : Number(product.stock ?? 0)
    const delta = targetStock - currentStock

    // 1. Update stock first via logged inventory adjustment so reserved-stock conflicts fail fast.
    if (delta !== 0) {
      if (!variant) {
        throw new ApiError('This listing has no variant SKU yet. Create a variant before adjusting stock.', 409)
      }
      await http('/inventory/adjust', {
        method: 'POST',
        body: { variantId: variant.id ?? variant._id, delta, reason },
      })
    }

    // 2. Update authoritative pricing on the parent product.
    const res = await http(`/products/${product.id}`, {
      method: 'PATCH',
      body: { basePrice, discountPrice },
    })

    // 3. Keep primary variant pricing aligned with the product (never send stockQuantity here).
    if (variant) {
      await http(`/products/${product.id}/variants/${variant.id ?? variant._id}`, {
        method: 'PATCH',
        body: { price: basePrice, discountPrice },
      })
    }

    emitLiveChange('products')
    return adaptProduct(res.product ?? res)
  },
  remove: async (id) => {
    if (USE_MOCK) return resource.remove(id)
    const res = await http(`/products/${id}`, { method: 'DELETE' })
    emitLiveChange('products')
    return res
  },
  listReviews: async (productId) => {
    if (!USE_MOCK) return []
    return call(() => db.all('reviews').filter((r) => r.productId === productId || (r.productId === '*' && (db.find('products', productId)?.reviews ?? 0) > 0)), `/products/${productId}/reviews`)
  },
  addReview: async (productId, body) => {
    if (!USE_MOCK) throw new ApiError('Product reviews API is not enabled in this build yet.', 501)
    return call(() => {
      db.update('products', productId, (p) => ({ rating: Number(((p.rating * p.reviews + body.rating) / (p.reviews + 1)).toFixed(1)), reviews: p.reviews + 1 }))
      return db.insert('reviews', { id: `REV-${Date.now()}`, productId, date: now(), ...body })
    }, `/products/${productId}/reviews`, { method: 'POST', body })
  },
}
