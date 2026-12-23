import { api, http } from './apiClient'

/**
 * Live API clients for Phase 5 delivery, OTP, return, refund, upload, and notification endpoints.
 * Mock mode (VITE_USE_MOCK !== 'false') remains intact for the existing preview.
 */
export const deliveryPartnerApi = {
  register: (body) => http('/delivery-partners/register', { method: 'POST', body }),
  me: () => http('/delivery-partners/me'),
  setAvailability: (availabilityStatus) => http('/delivery-partners/me/availability', { method: 'PATCH', body: { availabilityStatus } }),
  list: (params) => http('/delivery-partners', { params }),
  review: (id, body) => http(`/delivery-partners/${id}/review`, { method: 'PATCH', body }),
}

export const deliveryApi = {
  list: (params) => http('/deliveries', { params }),
  assign: (body) => http('/deliveries/assign', { method: 'POST', body }),
  accept: (id, note) => http(`/deliveries/${id}/accept`, { method: 'POST', body: { note } }),
  pickup: (id, note) => http(`/deliveries/${id}/pickup`, { method: 'POST', body: { note } }),
  setStatus: (id, status, note) => http(`/deliveries/${id}/status`, { method: 'PATCH', body: { status, note } }),
  generateOtp: (id) => http(`/deliveries/${id}/otp`, { method: 'POST' }),
  verifyOtp: (id, otp) => http(`/deliveries/${id}/verify-otp`, { method: 'POST', body: { otp } }),
}

export const returnApi = {
  list: (params) => http('/returns', { params }),
  get: (id) => http(`/returns/${id}`),
  create: (body) => http('/returns', { method: 'POST', body }),
  approve: (id, body) => http(`/returns/${id}/approve`, { method: 'POST', body }),
  reject: (id, remarks) => http(`/returns/${id}/reject`, { method: 'POST', body: { remarks } }),
  pickup: (id, note) => http(`/returns/${id}/pickup`, { method: 'POST', body: { note } }),
  inspect: (id, body) => http(`/returns/${id}/inspect`, { method: 'POST', body }),
}

export const refundApi = {
  list: (params) => http('/refunds', { params }),
  setStatus: (id, body) => http(`/refunds/${id}/status`, { method: 'PATCH', body }),
}

export const uploadApi = {
  list: (params) => http('/uploads', { params }),
  uploadImages: async (files, { purpose = 'PRODUCT_IMAGE', productId } = {}) => {
    const form = new FormData()
    form.append('purpose', purpose)
    if (productId) form.append('productId', productId)
    for (const file of files) form.append('images', file)
    const res = await api.post('/uploads', form, { headers: { 'Content-Type': 'multipart/form-data' } })
    return res.data
  },
  replaceImage: async (id, file) => {
    const form = new FormData()
    form.append('image', file)
    const res = await api.put(`/uploads/${id}`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
    return res.data
  },
  remove: (id) => http(`/uploads/${id}`, { method: 'DELETE' }),
}

export const notificationApi = {
  list: (params) => http('/notifications', { params }),
  markRead: (id) => http(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => http('/notifications/read-all', { method: 'PATCH' }),
}
