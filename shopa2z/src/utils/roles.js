export const ROLES = {
  customer: { label: 'Customer', home: '/account' },
  farmer: { label: 'Farmer', home: '/farmer/dashboard' },
  seller: { label: 'Seller', home: '/seller/dashboard' },
  delivery: { label: 'Delivery Partner', home: '/delivery/dashboard' },
  admin: { label: 'Admin', home: '/admin' },
  superadmin: { label: 'Super Admin', home: '/admin' },
}
export const isAdmin = (user) => user?.role === 'admin' || user?.role === 'superadmin'

/** Only a super admin may touch admin-level accounts or change anyone's role. */
export const canManage = (actor, target) => actor?.role === 'superadmin' ? actor.id !== target.id : actor?.role === 'admin' && !isAdmin(target)
export const canChangeRole = (actor, target) => actor?.role === 'superadmin' && actor.id !== target.id
