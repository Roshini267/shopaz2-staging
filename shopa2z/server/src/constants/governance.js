export const BANNER_PLACEMENTS = Object.freeze([
  'HERO',
  'PROMO',
  'CATEGORY',
  'CAMPAIGN',
  'SPECIAL_OFFER',
])

export const COMMISSION_TYPES = Object.freeze({
  PERCENTAGE: 'PERCENTAGE',
  FIXED: 'FIXED',
})

export const PAYOUT_STATUS = Object.freeze({
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  ON_HOLD: 'ON_HOLD',
})

export const ALL_PAYOUT_STATUSES = Object.freeze(Object.values(PAYOUT_STATUS))

export const PAYOUT_TRANSITIONS = Object.freeze({
  [PAYOUT_STATUS.PENDING]: [PAYOUT_STATUS.APPROVED, PAYOUT_STATUS.ON_HOLD, PAYOUT_STATUS.FAILED],
  [PAYOUT_STATUS.ON_HOLD]: [PAYOUT_STATUS.PENDING, PAYOUT_STATUS.APPROVED, PAYOUT_STATUS.FAILED],
  [PAYOUT_STATUS.APPROVED]: [PAYOUT_STATUS.PROCESSING, PAYOUT_STATUS.COMPLETED, PAYOUT_STATUS.ON_HOLD, PAYOUT_STATUS.FAILED],
  [PAYOUT_STATUS.PROCESSING]: [PAYOUT_STATUS.COMPLETED, PAYOUT_STATUS.FAILED],
  [PAYOUT_STATUS.FAILED]: [PAYOUT_STATUS.PENDING, PAYOUT_STATUS.APPROVED],
  [PAYOUT_STATUS.COMPLETED]: [],
})

export const DEFAULT_PLATFORM_SETTINGS = Object.freeze({
  general: {
    websiteName: 'ShopEZ',
    websiteDescription: 'Everything You Need. One Destination.',
    supportEmail: 'support@shopez.example',
    supportPhone: '',
    logoUrl: '/assets/images/logo.svg',
  },
  commerce: {
    defaultCurrency: 'INR',
    minOrderAmount: 0,
    maxOrderQuantity: 50,
    defaultDeliveryCharge: 40,
    freeDeliveryThreshold: 499,
  },
  tax: {
    enabled: false,
    defaultGstPercent: 18,
    pricesIncludeTax: true,
  },
  returns: {
    returnWindowDays: 7,
    requireEvidenceForDamage: true,
    autoApproveReturns: false,
  },
  inventory: {
    defaultReorderThreshold: 10,
    lowStockAlertsEnabled: true,
  },
  seller: {
    defaultCommissionPercent: 5,
    requireAdminApproval: true,
  },
  notifications: {
    inAppEnabled: true,
    emailEnabled: false,
    smsEnabled: false,
  },
})
