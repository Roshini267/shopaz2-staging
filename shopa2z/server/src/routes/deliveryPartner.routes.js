import { Router } from 'express'
import { ADMIN_ROLES, ROLES } from '../constants/roles.js'
import { requireActiveAccount, requireAuth, requireRole } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as deliveryService from '../services/delivery.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

// Delivery partner onboarding (any authenticated non-admin user can apply)
router.post(
  '/register',
  requireAuth,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const partner = await deliveryService.registerPartnerProfile(req.user, req.body)
    res.status(201).json({ status: 'ok', partner })
  }),
)

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const partner = await deliveryService.getMyPartnerProfile(req.user)
    res.status(200).json({ status: 'ok', partner })
  }),
)

router.patch(
  '/me/availability',
  requireAuth,
  requireRole(ROLES.DELIVERY_PARTNER, ...ADMIN_ROLES),
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const partner = await deliveryService.updateAvailability(req.user, req.body?.availabilityStatus)
    res.status(200).json({ status: 'ok', partner })
  }),
)

// Admin management
router.get(
  '/',
  requireAuth,
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  asyncHandler(async (req, res) => {
    const data = await deliveryService.listPartners(req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.patch(
  '/:id/review',
  requireAuth,
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const partner = await deliveryService.reviewPartner(req.params.id, req.body || {}, req.user)
    res.status(200).json({ status: 'ok', partner })
  }),
)

export default router
