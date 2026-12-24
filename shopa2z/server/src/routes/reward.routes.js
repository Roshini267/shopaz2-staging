import { Router } from 'express'
import { ADMIN_ROLES } from '../constants/roles.js'
import { requireActiveAccount, requireAuth, requireRole } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as rewardService from '../services/reward.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = await rewardService.getMyRewards(req.user._id, req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.post(
  '/redeem',
  requireAuth,
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const data = await rewardService.redeemRewards(req.user._id, req.body)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.post(
  '/adjust',
  requireAuth,
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const data = await rewardService.earnOrAdjustRewards(req.body || {})
    res.status(201).json({ status: 'ok', ...data })
  }),
)

export default router
