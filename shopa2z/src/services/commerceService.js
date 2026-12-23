import { http } from './apiClient'

/**
 * Live API clients for Phase 4 commerce & inventory endpoints (/api/v1/*).
 * All calls go through the shared Axios client with `withCredentials: true`
 * and automatic double-submit CSRF headers.
 * Mock mode (VITE_USE_MOCK !== 'false') remains intact for the existing preview.
 */
export const categoryApi = {
  list: (params) => http('/categories', { params }),
  getById: (id) => http(`/categories/${id}`),
  getBySlug: (slug) => http(`/categories/slug/${slug}`),
  create: (body) => http('/categories', { method: 'POST', body }),
  update: (id, body) => http(`/categories/${id}`, { method: 'PATCH', body }),
  remove: (id, hard = false) => http(`/categories/${id}`, { method: 'DELETE', params: hard ? { hard: 'true' } : undefined }),
}

export const catalogApi = {
  list: (params) => http('/products', { params }),
  getById: (idOrSlug) => http(`/products/${idOrSlug}`),
  create: (body) => http('/products', { method: 'POST', body }),
  update: (id, body) => http(`/products/${id}`, { method: 'PATCH', body }),
  approve: (id, approvalStatus) => http(`/products/${id}/approval`, { method: 'PATCH', body: { approvalStatus } }),
  remove: (id) => http(`/products/${id}`, { method: 'DELETE' }),
  listVariants: (productId) => http(`/products/${productId}/variants`),
  createVariant: (productId, body) => http(`/products/${productId}/variants`, { method: 'POST', body }),
  updateVariant: (productId, variantId, body) => http(`/products/${productId}/variants/${variantId}`, { method: 'PATCH', body }),
  removeVariant: (productId, variantId) => http(`/products/${productId}/variants/${variantId}`, { method: 'DELETE' }),
}

export const inventoryApi = {
  overview: (params) => http('/inventory/overview', { params }),
  lowStock: (params) => http('/inventory/low-stock', { params }),
  outOfStock: (params) => http('/inventory/out-of-stock', { params }),
  logs: (params) => http('/inventory/logs', { params }),
  report: () => http('/inventory/report'),
  stockIn: (body) => http('/inventory/stock-in', { method: 'POST', body }),
  adjust: (body) => http('/inventory/adjust', { method: 'POST', body }),
  setReorderPoint: (variantId, reorderPoint) => http(`/inventory/reorder-point/${variantId}`, { method: 'PATCH', body: { reorderPoint } }),
}

export const cartApi = {
  get: () => http('/cart'),
  addItem: (body) => http('/cart/items', { method: 'POST', body }),
  updateQty: (variantId, quantity) => http(`/cart/items/${variantId}`, { method: 'PATCH', body: { quantity } }),
  removeItem: (variantId) => http(`/cart/items/${variantId}`, { method: 'DELETE' }),
  clear: () => http('/cart', { method: 'DELETE' }),
}

export const wishlistApi = {
  get: () => http('/wishlist'),
  check: (productId) => http(`/wishlist/check/${productId}`),
  add: (productId) => http('/wishlist/items', { method: 'POST', body: { productId } }),
  remove: (productId) => http(`/wishlist/items/${productId}`, { method: 'DELETE' }),
  clear: () => http('/wishlist', { method: 'DELETE' }),
}

export const orderApi = {
  list: (params) => http('/orders', { params }),
  get: (id) => http(`/orders/${id}`),
  place: (body) => http('/orders', { method: 'POST', body }),
  cancel: (id, reason) => http(`/orders/${id}/cancel`, { method: 'POST', body: { reason } }),
  setStatus: (id, status, note) => http(`/orders/${id}/status`, { method: 'PATCH', body: { status, note } }),
}
