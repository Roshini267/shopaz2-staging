import { Router } from 'express'
import { ADMIN_ROLES, ROLES } from '../constants/roles.js'
import { requireActiveAccount, requireAuth, requireOwnership, requireRole } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import { User } from '../models/User.js'
import { provisionUser } from '../services/auth.service.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { ensureObjectId } from '../utils/slug.js'
import { validateFullName } from '../utils/validation.js'

/**
 * Protected routes enforcing RBAC, account-status gating, ownership checks,
 * self-service profile safety, and admin-only user provisioning.
 */
const router = Router()

const BLOCKED_PROFILE_FIELDS = ['role', 'accountStatus', 'passwordHash', 'password', 'isEmailVerified', 'isPhoneVerified']
const EDITABLE_PROFILE_FIELDS = ['city', 'state', 'village', 'district', 'business', 'dob', 'gender', 'addresses', 'prefs']

// Own-profile (or Admin) read with real target user lookup
router.get(
  '/users/:id/profile',
  requireAuth,
  requireOwnership((req) => req.params.id),
  asyncHandler(async (req, res) => {
    const uid = ensureObjectId(req.params.id, 'userId')
    const target = await User.findById(uid)
    if (!target) throw new ApiError(404, 'User not found')
    res.status(200).json({ status: 'ok', user: target.toPublicJSON() })
  }),
)

// Own-profile update (strictly blocks role / accountStatus / privilege escalation)
router.patch(
  '/users/:id',
  requireAuth,
  requireOwnership((req) => req.params.id),
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const body = req.body || {}
    for (const forbidden of BLOCKED_PROFILE_FIELDS) {
      if (body[forbidden] !== undefined) {
        throw new ApiError(403, `Cannot modify restricted field "${forbidden}" through profile update`)
      }
    }
    const uid = ensureObjectId(req.params.id, 'userId')
    const target = await User.findById(uid)
    if (!target) throw new ApiError(404, 'User not found')

    if (body.fullName !== undefined || body.name !== undefined) {
      target.fullName = validateFullName(body.fullName ?? body.name)
    }
    for (const field of EDITABLE_PROFILE_FIELDS) {
      if (body[field] !== undefined) {
        target[field] = body[field]
      }
    }
    await target.save()
    res.status(200).json({ status: 'ok', user: target.toPublicJSON() })
  }),
)

// Seller area (requires ACTIVE verified account)
router.get(
  '/seller/access-check',
  requireAuth,
  requireRole(ROLES.SELLER, ...ADMIN_ROLES),
  requireActiveAccount,
  (req, res) => {
    res.status(200).json({ status: 'ok', area: 'seller', role: req.user.role })
  },
)

// Farmer area (preserved from ShopA2Z, requires ACTIVE verified account)
router.get(
  '/farmer/access-check',
  requireAuth,
  requireRole(ROLES.FARMER, ...ADMIN_ROLES),
  requireActiveAccount,
  (req, res) => {
    res.status(200).json({ status: 'ok', area: 'farmer', role: req.user.role })
  },
)

// Delivery Partner area
router.get(
  '/delivery/access-check',
  requireAuth,
  requireRole(ROLES.DELIVERY_PARTNER, ...ADMIN_ROLES),
  requireActiveAccount,
  (req, res) => {
    res.status(200).json({ status: 'ok', area: 'delivery', role: req.user.role })
  },
)

// Admin area
router.get(
  '/admin/access-check',
  requireAuth,
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  (req, res) => {
    res.status(200).json({ status: 'ok', area: 'admin', role: req.user.role })
  },
)

// Admin-only provisioning for DELIVERY_PARTNER / ADMIN / SUPER_ADMIN accounts
router.post(
  '/admin/users',
  requireAuth,
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const user = await provisionUser(req.user, req.body || {})
    res.status(201).json({ status: 'ok', user })
  }),
)

export default router
