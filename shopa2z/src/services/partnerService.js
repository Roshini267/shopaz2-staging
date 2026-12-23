import { adaptUser, emitLiveChange, unwrapList } from './adapters'
import { ApiError, USE_MOCK, call, http } from './apiClient'
import { db, newId, now } from './mockDb'
import { createResource } from './resource'

const resource = createResource('applications', 'APP')

const STATUS_MAP = { ACTIVE: 'Approved', PENDING_VERIFICATION: 'Pending', DEACTIVATED: 'Rejected', SUSPENDED: 'Rejected' }
const adaptSellerApp = (s) => {
  const u = adaptUser(s)
  return {
    id: u.id,
    userId: u.id,
    type: u.role === 'farmer' ? 'farmer' : 'seller',
    name: u.name,
    business: u.business || u.name,
    phone: u.phone || '',
    email: u.email || '',
    district: u.district || u.city || '',
    state: u.state || '',
    details: { Role: u.role, Business: u.business || '—', Email: u.email || '—' },
    document: '',
    date: u.joined,
    status: STATUS_MAP[s.accountStatus] ?? 'Pending',
    remarks: '',
  }
}

export const partnerService = {
  list: async (params) => {
    if (USE_MOCK) return resource.list(params)
    const res = await http('/admin/sellers', { params })
    return unwrapList(res).map(adaptSellerApp)
  },
  get: async (id) => {
    if (USE_MOCK) return resource.get(id)
    const res = await http(`/admin/sellers/${id}`)
    return adaptSellerApp(res.seller ?? res)
  },
  apply: async (body) => {
    if (USE_MOCK) {
      return call(() => {
        const open = db.all('applications').some((a) => a.userId === body.userId && a.type === body.type && a.status === 'Pending')
        if (open) throw new Error('Your application is already with our team. We will notify you once it is reviewed.')
        return db.insert('applications', { id: newId('APP'), date: now(), status: 'Pending', remarks: '', ...body })
      }, '/applications', { method: 'POST', body })
    }
    throw new ApiError('In live mode, register directly as a Seller or Farmer account to await admin approval.', 501)
  },
  decide: async (id, status, remarks) => {
    if (!USE_MOCK) {
      const action = status === 'Approved' ? 'APPROVE' : 'REJECT'
      const res = await http(`/admin/sellers/${id}/status`, { method: 'PATCH', body: { action, note: remarks } })
      emitLiveChange('applications', 'users')
      return adaptSellerApp(res.seller ?? res)
    }
    return call(() => {
      const app = db.update('applications', id, { status, remarks })
      if (app.userId && db.find('users', app.userId)) {
        if (status === 'Approved') db.update('users', app.userId, { role: app.type, business: app.business, village: app.details?.Village, district: app.district, state: app.state })
        db.insert('notifications', { id: newId('NTF'), userId: app.userId, title: `Your ${app.type} application was ${status.toLowerCase()}`, body: remarks || (status === 'Approved' ? 'Your dashboard is ready.' : 'Contact support for details.'), to: status === 'Approved' ? `/${app.type}/dashboard` : '/help', date: now(), read: false })
      }
      return app
    }, `/applications/${id}/decision`, { method: 'POST', body: { status, remarks } })
  },
}
