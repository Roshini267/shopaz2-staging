import { Router } from 'express'
import { ADMIN_ROLES, ROLES } from '../constants/roles.js'
import { requireActiveAccount, requireAuth, requireOwnership, requireRole } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import { provisionUser } from '../services/auth.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

/**
 * Minimal Phase 3 protected route skeletons used to enforce and verify RBAC,
 * account-status gating, ownership checks, and admin-only user provisioning.
 */
const router = Router()

// Customer / own-profile ownership check
router.get(
  '/users/:id/profile',
  requireAuth,
  requireOwnership((req) => req.params.id),
  (req, res) => {
    res.status(200).json({ status: 'ok', user: req.user.toPublicJSON() })
  },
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
