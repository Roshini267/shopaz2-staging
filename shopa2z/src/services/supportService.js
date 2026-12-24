import { adaptNotification, adaptReturn, emitLiveChange, unwrapList } from './adapters'
import { ApiError, USE_MOCK, call, http } from './apiClient'
import { db, newId, now } from './mockDb'
import { createResource } from './resource'

const COMPLAINT_CATEGORY_MAP = {
  'Product damage': 'PRODUCT',
  'Late delivery': 'DELIVERY',
  'Seller dispute': 'ORDER',
  'Payment problem': 'PAYMENT',
  Other: 'OTHER',
}

const adaptComplaint = (c) => ({
  ...c,
  id: c.id ?? c._id,
  ticketId: c.ticketNumber ?? c.id,
  type: c.type ?? c.category ?? 'OTHER',
  customerName: c.customerName ?? c.user?.fullName ?? 'Customer',
  against: c.against ?? 'Seller',
  orderId: c.orderId ?? (typeof c.order === 'object' ? (c.order?.orderNumber ?? c.order?._id) : c.order) ?? '',
  details: c.details ?? c.message ?? '',
  date: c.createdAt ?? c.date,
  message: c.message ?? c.details ?? '',
  images: Array.isArray(c.images) ? c.images : [],
  status: c.status === 'OPEN' ? 'Open' : c.status === 'IN_PROGRESS' ? 'In progress' : c.status === 'RESOLVED' ? 'Resolved' : c.status === 'CLOSED' ? 'Closed' : c.status,
  remarks: c.adminRemarks ? [{ by: 'ShopEZ Support', text: c.adminRemarks, at: c.resolvedAt ?? c.updatedAt }] : (Array.isArray(c.remarks) ? c.remarks : []),
})

const complaintsResource = createResource('complaints', 'CMP')
export const complaintService = {
  list: async (params) => {
    if (USE_MOCK) return complaintsResource.list(params)
    const path = params?.scope === 'all' ? '/complaints' : '/complaints/my'
    const res = await http(path, { params })
    return unwrapList(res).map(adaptComplaint)
  },
  get: async (id) => {
    if (USE_MOCK) return complaintsResource.get(id)
    const res = await http('/complaints/my')
    const hit = unwrapList(res).map(adaptComplaint).find((c) => c.id === id || c.ticketId === id)
    if (!hit) throw new ApiError('Complaint not found', 404)
    return hit
  },
  create: async (body) => {
    if (USE_MOCK) return complaintsResource.create({ date: now(), status: 'Open', remarks: [], images: [], ...body })
    const res = await http('/complaints', {
      method: 'POST',
      body: {
        category: COMPLAINT_CATEGORY_MAP[body.type] ?? body.category ?? 'OTHER',
        subject: body.subject,
        message: body.message ?? body.details ?? body.description,
        orderId: body.orderId || undefined,
      },
    })
    emitLiveChange('complaints')
    return adaptComplaint(res.complaint ?? res)
  },
  addRemark: async (id, remark, status) => {
    if (USE_MOCK) return call(() => db.update('complaints', id, (c) => ({ status: status ?? c.status, remarks: remark.text ? [...c.remarks, { ...remark, at: now() }] : c.remarks })), `/complaints/${id}/remarks`, { method: 'POST', body: { remark, status } })
    const statusMap = { Open: 'OPEN', 'In progress': 'IN_PROGRESS', Resolved: 'RESOLVED', Closed: 'CLOSED' }
    const res = await http(`/complaints/${id}`, {
      method: 'PATCH',
      body: {
        ...(status ? { status: statusMap[status] ?? String(status).toUpperCase() } : {}),
        ...(remark?.text ? { adminRemarks: remark.text } : {}),
      },
    })
    emitLiveChange('complaints')
    return adaptComplaint(res.complaint ?? res)
  },
}

export const RETURN_FLOW = ['Requested', 'Approved', 'Picked up', 'Refunded']
const returnsResource = createResource('returns', 'RET')
export const returnService = {
  list: async (params) => {
    if (USE_MOCK) return returnsResource.list(params)
    const res = await http('/returns', { params })
    return unwrapList(res).map(adaptReturn)
  },
  get: async (id) => {
    if (USE_MOCK) return returnsResource.get(id)
    const res = await http(`/returns/${id}`)
    return adaptReturn(res.returnRequest ?? res)
  },
  create: async (body) => {
    if (USE_MOCK) return returnsResource.create({ date: now(), status: 'Requested', images: [], history: [{ status: 'Requested', at: now() }], ...body })
    const res = await http('/returns', { method: 'POST', body })
    emitLiveChange('returns')
    return adaptReturn(res.returnRequest ?? res)
  },
  setStatus: (id, status) => call(() => {
    const r = db.update('returns', id, (x) => ({ status, history: [...x.history, { status, at: now() }] }))
    db.insert('notifications', { id: newId('NTF'), userId: r.customerId, title: `Return ${r.id}: ${status.toLowerCase()}`, body: r.productName, to: '/returns', date: now(), read: false })
    return r
  }, `/returns/${id}/status`, { method: 'PATCH', body: { status } }),
}

const enquiries = createResource('enquiries', 'ENQ')
export const enquiryService = {
  list: async (params) => (USE_MOCK ? enquiries.list(params) : []),
  create: async (body) => {
    if (USE_MOCK) return enquiries.create({ date: now(), status: 'Received', ...body })
    throw new ApiError('Enquiry and newsletter delivery requires an email provider (not enabled yet).', 501)
  },
  update: async (id, body) => {
    if (USE_MOCK) return enquiries.update(id, body)
    throw new ApiError('Enquiries module is not enabled on this API build yet.', 501)
  },
}

const mockNotifications = createResource('notifications', 'NTF')
export const notificationService = {
  list: async (params) => {
    if (USE_MOCK) return mockNotifications.list(params)
    const res = await http('/notifications', { params })
    return unwrapList(res).map(adaptNotification)
  },
  update: async (id, patch) => {
    if (USE_MOCK) return mockNotifications.update(id, patch)
    const res = await http(`/notifications/${id}/read`, { method: 'PATCH' })
    emitLiveChange('notifications')
    return adaptNotification(res.notification ?? res)
  },
  markAllRead: async (userId) => {
    if (!USE_MOCK) {
      const res = await http('/notifications/read-all', { method: 'PATCH' })
      emitLiveChange('notifications')
      return res
    }
    return call(() => {
      db.all('notifications').filter((n) => n.userId === userId && !n.read).forEach((n) => db.update('notifications', n.id, { read: true }))
      return { done: true }
    }, '/notifications/read', { method: 'POST' })
  },
}
