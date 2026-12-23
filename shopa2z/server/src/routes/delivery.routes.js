import { Router } from 'express'
import { DELIVERY_STATUS } from '../constants/operations.js'
import { ADMIN_ROLES, ROLES } from '../constants/roles.js'
import { requireActiveAccount, requireAuth, requireRole } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as deliveryService from '../services/delivery.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.use(requireAuth)

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await deliveryService.listDeliveries(req.user, req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.post(
  '/assign',
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const delivery = await deliveryService.assignDelivery({
      orderId: req.body?.orderId,
      partnerUserId: req.body?.deliveryPartnerId,
      estimatedDelivery: req.body?.estimatedDelivery,
      adminUser: req.user,
    })
    res.status(201).json({ status: 'ok', delivery })
  }),
)

router.post(
  '/:id/accept',
  requireRole(ROLES.DELIVERY_PARTNER, ...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const delivery = await deliveryService.transitionDeliveryStatus({
      deliveryId: req.params.id,
      nextStatus: DELIVERY_STATUS.ACCEPTED,
      actor: req.user,
      note: req.body?.note,
    })
    res.status(200).json({ status: 'ok', delivery })
  }),
)

router.post(
  '/:id/pickup',
  requireRole(ROLES.DELIVERY_PARTNER, ...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const delivery = await deliveryService.transitionDeliveryStatus({
      deliveryId: req.params.id,
      nextStatus: DELIVERY_STATUS.PICKED_UP,
      actor: req.user,
      note: req.body?.note,
    })
    res.status(200).json({ status: 'ok', delivery })
  }),
)

router.patch(
  '/:id/status',
  requireRole(ROLES.DELIVERY_PARTNER, ...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const delivery = await deliveryService.transitionDeliveryStatus({
      deliveryId: req.params.id,
      nextStatus: req.body?.status,
      actor: req.user,
      note: req.body?.note,
    })
    res.status(200).json({ status: 'ok', delivery })
  }),
)

router.post(
  '/:id/otp',
  requireRole(ROLES.DELIVERY_PARTNER, ...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const result = await deliveryService.generateDeliveryOtp({
      deliveryId: req.params.id,
      actor: req.user,
    })
    res.status(200).json({ status: 'ok', ...result })
  }),
)

router.post(
  '/:id/verify-otp',
  requireRole(ROLES.DELIVERY_PARTNER, ...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const delivery = await deliveryService.verifyDeliveryOtp({
      deliveryId: req.params.id,
      otp: req.body?.otp,
      actor: req.user,
    })
    res.status(200).json({ status: 'ok', delivery })
  }),
)

export default router
