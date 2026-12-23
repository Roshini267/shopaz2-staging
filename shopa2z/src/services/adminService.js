import { http } from './apiClient'

/**
 * Live API client for Phase 6 Admin Governance, Banners, Commissions,
 * Payouts, Platform Settings, Analytics & Audit Logs (/api/v1/admin/*).
 * Mock mode (VITE_USE_MOCK !== 'false') remains intact until MongoDB Atlas is connected.
 */
export const adminApi = {
  dashboard: (params) => http('/admin/dashboard', { params }),

  // Users
  listUsers: (params) => http('/admin/users', { params }),
  getUser: (id) => http(`/admin/users/${id}`),
  setUserStatus: (id, accountStatus) => http(`/admin/users/${id}/status`, { method: 'PATCH', body: { accountStatus } }),
  setUserRole: (id, role) => http(`/admin/users/${id}/role`, { method: 'PATCH', body: { role } }),

  // Sellers
  listSellers: (params) => http('/admin/sellers', { params }),
  getSeller: (id) => http(`/admin/sellers/${id}`),
  reviewSeller: (id, action, note) => http(`/admin/sellers/${id}/status`, { method: 'PATCH', body: { action, note } }),

  // Banners
  listBanners: (params) => http('/admin/banners', { params }),
  activeBanners: (params) => http('/banners/active', { params }),
  createBanner: (body) => http('/admin/banners', { method: 'POST', body }),
  updateBanner: (id, body) => http(`/admin/banners/${id}`, { method: 'PATCH', body }),
  deleteBanner: (id) => http(`/admin/banners/${id}`, { method: 'DELETE' }),

  // Commissions
  listCommissions: () => http('/admin/commissions'),
  createCommission: (body) => http('/admin/commissions', { method: 'POST', body }),
  updateCommission: (id, body) => http(`/admin/commissions/${id}`, { method: 'PATCH', body }),
  calculateCommission: (body) => http('/admin/commissions/calculate', { method: 'POST', body }),

  // Payouts (demo ledger — no real bank transfers)
  listPayouts: (params) => http('/admin/payouts', { params }),
  sellerBalance: (sellerId) => http(`/admin/payouts/seller/${sellerId}/balance`),
  createPayout: (body) => http('/admin/payouts', { method: 'POST', body }),
  setPayoutStatus: (id, body) => http(`/admin/payouts/${id}/status`, { method: 'PATCH', body }),

  // Platform Settings
  getSettings: () => http('/admin/settings'),
  updateSettings: (body) => http('/admin/settings', { method: 'PATCH', body }),

  // Analytics
  salesAnalytics: (params) => http('/admin/analytics/sales', { params }),
  orderAnalytics: (params) => http('/admin/analytics/orders', { params }),
  productAnalytics: (params) => http('/admin/analytics/products', { params }),
  sellerAnalytics: (params) => http('/admin/analytics/sellers', { params }),
  inventoryAnalytics: (params) => http('/admin/analytics/inventory', { params }),
  deliveryAnalytics: (params) => http('/admin/analytics/deliveries', { params }),
  returnAnalytics: (params) => http('/admin/analytics/returns', { params }),

  // Audit Logs
  auditLogs: (params) => http('/admin/audit-logs', { params }),
}
