import { categoryName } from '@/data/categories'
import { adaptProduct, emitLiveChange, unwrapList } from './adapters'
import { ApiError, USE_MOCK, call, http } from './apiClient'
import { db, now } from './mockDb'
import { createResource } from './resource'

const resource = createResource('products', 'PRD')

export const searchText = (p) => `${p.name ?? ''} ${p.brand ?? ''} ${categoryName(p.category) ?? ''} ${p.sellerName ?? ''} ${p.variety ?? ''} ${p.sub ?? ''} ${p.description ?? ''}`.toLowerCase()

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
    let categoryId = body.category
    if (typeof categoryId === 'string' && !/^[0-9a-fA-F]{24}$/.test(categoryId)) {
      const catRes = await http(`/categories/slug/${encodeURIComponent(categoryId.trim().toLowerCase())}`)
      categoryId = catRes.category?.id ?? catRes.category?._id ?? categoryId
    }
    const basePrice = Number(body.basePrice ?? body.mrp ?? body.price ?? 0)
    const selling = Number(body.price ?? basePrice)
    const discountPrice = body.discountPrice !== undefined
      ? body.discountPrice
      : (selling < basePrice ? selling : null)
    const specifications = body.specifications ?? {
      ...(body.specs && typeof body.specs === 'object' ? body.specs : {}),
      ...(body.warranty ? { Warranty: body.warranty } : {}),
    }
    const res = await http('/products', {
      method: 'POST',
      body: {
        name: body.name,
        description: body.description,
        brand: body.brand,
        category: categoryId,
        images: Array.isArray(body.images) ? body.images : (body.image ? [body.image] : []),
        specifications,
        basePrice,
        discountPrice,
        kind: body.kind === 'produce' ? 'produce' : 'product',
        unit: body.unit || 'piece',
      },
    })
    const created = res.product ?? res
    let variants = Array.isArray(created.variants) ? created.variants : []
    if (!variants.length && body.stock !== undefined) {
      const catCode = String(body.category || 'ITEM').replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase()
      const sku = `SHPZ-${catCode}-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 90 + 10)}`
      const vRes = await http(`/products/${created.id ?? created._id}/variants`, {
        method: 'POST',
        body: {
          sku,
          attributes: { unit: body.unit || 'piece' },
          price: basePrice,
          discountPrice,
          stockQuantity: Math.max(0, Math.floor(Number(body.stock) || 0)),
        },
      })
      if (vRes.variant) variants = [vRes.variant]
    }
    emitLiveChange('products')
    return adaptProduct({ ...created, variants })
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
    if (!USE_MOCK) {
      const res = await http(`/products/${productId}/reviews`)
      return unwrapList(res).map((r) => ({
        ...r,
        id: r.id ?? r._id,
        name: r.userName ?? r.name ?? 'ShopEZ Customer',
        date: r.createdAt ?? r.date,
        text: r.comment ?? r.text ?? '',
      }))
    }
    return call(() => db.all('reviews').filter((r) => r.productId === productId || (r.productId === '*' && (db.find('products', productId)?.reviews ?? 0) > 0)), `/products/${productId}/reviews`)
  },
  addReview: async (productId, body) => {
    if (!USE_MOCK) {
      const res = await http(`/products/${productId}/reviews`, {
        method: 'POST',
        body: {
          rating: Number(body.rating),
          title: body.title ?? '',
          comment: body.comment ?? body.text ?? '',
        },
      })
      emitLiveChange('products')
      return {
        ...res.review,
        name: res.review?.userName ?? body.name ?? 'ShopEZ Customer',
        date: res.review?.createdAt,
        text: res.review?.comment ?? '',
      }
    }
    return call(() => {
      db.update('products', productId, (p) => ({ rating: Number(((p.rating * p.reviews + body.rating) / (p.reviews + 1)).toFixed(1)), reviews: p.reviews + 1 }))
      return db.insert('reviews', { id: `REV-${Date.now()}`, productId, date: now(), ...body })
    }, `/products/${productId}/reviews`, { method: 'POST', body })
  },
}
