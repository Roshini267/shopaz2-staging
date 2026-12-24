import { Router } from 'express'
import { ADMIN_ROLES } from '../constants/roles.js'
import { requireActiveAccount, requireAuth, requireRole } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as couponService from '../services/coupon.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.get(
  '/active',
  asyncHandler(async (_req, res) => {
    const data = await couponService.listActiveCoupons()
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.post(
  '/validate',
  asyncHandler(async (req, res) => {
    const data = await couponService.validateCoupon(req.body?.code, req.body?.subtotal)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.get(
  '/',
  requireAuth,
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  asyncHandler(async (req, res) => {
    const data = await couponService.listAllCoupons(req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.post(
  '/',
  requireAuth,
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const coupon = await couponService.createCoupon(req.body, req.user)
    res.status(201).json({ status: 'ok', coupon })
  }),
)

router.patch(
  '/:id',
  requireAuth,
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const coupon = await couponService.updateCoupon(req.params.id, req.body)
    res.status(200).json({ status: 'ok', coupon })
  }),
)

router.delete(
  '/:id',
  requireAuth,
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const result = await couponService.deleteCoupon(req.params.id)
    res.status(200).json({ status: 'ok', ...result })
  }),
)

export default router
