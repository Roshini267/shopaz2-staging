export const ROLES = Object.freeze({
  CUSTOMER: 'CUSTOMER',
  SELLER: 'SELLER',
  DELIVERY_PARTNER: 'DELIVERY_PARTNER',
  ADMIN: 'ADMIN',
  // Preserved from existing ShopA2Z frontend codebase
  FARMER: 'FARMER',
  SUPER_ADMIN: 'SUPER_ADMIN',
})

export const ALL_ROLES = Object.freeze(Object.values(ROLES))

/** Roles allowed during public self-registration. ADMIN, SUPER_ADMIN, and DELIVERY_PARTNER are strictly blocked. */
export const PUBLIC_REGISTRATION_ROLES = Object.freeze([
  ROLES.CUSTOMER,
  ROLES.SELLER,
  ROLES.FARMER,
])

export const ADMIN_ROLES = Object.freeze([ROLES.ADMIN, ROLES.SUPER_ADMIN])

export const ACCOUNT_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  PENDING_VERIFICATION: 'PENDING_VERIFICATION',
  SUSPENDED: 'SUSPENDED',
  DEACTIVATED: 'DEACTIVATED',
})

export const ALL_ACCOUNT_STATUSES = Object.freeze(Object.values(ACCOUNT_STATUS))

/** Bidirectional mapping for seamless compatibility with existing ShopA2Z frontend role keys. */
export const ROLE_TO_CLIENT = Object.freeze({
  [ROLES.CUSTOMER]: 'customer',
  [ROLES.SELLER]: 'seller',
  [ROLES.DELIVERY_PARTNER]: 'delivery',
  [ROLES.ADMIN]: 'admin',
  [ROLES.FARMER]: 'farmer',
  [ROLES.SUPER_ADMIN]: 'superadmin',
})

export const CLIENT_TO_ROLE = Object.freeze(
  Object.fromEntries(Object.entries(ROLE_TO_CLIENT).map(([k, v]) => [v, k])),
)

export function normalizeRole(input) {
  if (!input || typeof input !== 'string') return ROLES.CUSTOMER
  const upper = input.trim().toUpperCase()
  if (ALL_ROLES.includes(upper)) return upper
  const lower = input.trim().toLowerCase()
  return CLIENT_TO_ROLE[lower] || upper
}
