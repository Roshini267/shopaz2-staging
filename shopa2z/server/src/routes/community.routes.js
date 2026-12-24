import { Router } from 'express'
import { requireActiveAccount, requireAuth } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as communityService from '../services/community.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await communityService.listCommunityPurchases(req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.post(
  '/',
  requireAuth,
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const deal = await communityService.createCommunityPurchase(req.body, req.user)
    res.status(201).json({ status: 'ok', deal })
  }),
)

router.post(
  '/:id/join',
  requireAuth,
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const deal = await communityService.joinCommunityPurchase(req.params.id, req.body, req.user)
    res.status(200).json({ status: 'ok', deal })
  }),
)

export default router
