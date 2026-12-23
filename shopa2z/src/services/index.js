export * from './adminService'
export * from './authService'
export * from './commerceService'
export * from './communityService'
export * from './operationsService'
export * from './marketService'
export * from './orderService'
export * from './partnerService'
export * from './productService'
export * from './supportService'
export { createResource } from './resource'

import { adaptUser, emitLiveChange, unwrapList } from './adapters'
import { USE_MOCK, http } from './apiClient'
import { createResource } from './resource'

const mockUsers = createResource('users', 'USR')

export const userService = {
  list: async (params) => {
    if (USE_MOCK) return mockUsers.list(params)
    const res = await http('/admin/users', { params })
    return unwrapList(res).map(adaptUser)
  },
  get: async (id) => {
    if (USE_MOCK) return mockUsers.get(id)
    const res = await http(`/admin/users/${id}`)
    return adaptUser(res.user ?? res)
  },
  update: async (id, body) => {
    if (USE_MOCK) return mockUsers.update(id, body)
    let res
    if (body.status) {
      const map = { Active: 'ACTIVE', Suspended: 'SUSPENDED', Pending: 'PENDING_VERIFICATION' }
      res = await http(`/admin/users/${id}/status`, { method: 'PATCH', body: { accountStatus: map[body.status] ?? body.status } })
    } else if (body.role) {
      const map = { customer: 'CUSTOMER', seller: 'SELLER', delivery: 'DELIVERY_PARTNER', admin: 'ADMIN', farmer: 'FARMER', superadmin: 'SUPER_ADMIN' }
      res = await http(`/admin/users/${id}/role`, { method: 'PATCH', body: { role: map[body.role] ?? body.role } })
    } else {
      res = await http(`/admin/users/${id}`, { method: 'PATCH', body })
    }
    emitLiveChange('users')
    return adaptUser(res.user ?? res)
  },
  create: mockUsers.create,
  remove: mockUsers.remove,
}
