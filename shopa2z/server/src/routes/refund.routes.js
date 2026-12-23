import { Router } from 'express'
import { ADMIN_ROLES } from '../constants/roles.js'
import { requireActiveAccount, requireAuth, requireRole } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as returnService from '../services/return.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.use(requireAuth)

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await returnService.listRefunds(req.user, req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.patch(
  '/:id/status',
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const refund = await returnService.updateRefundStatus({
      refundId: req.params.id,
      status: req.body?.status,
      notes: req.body?.notes,
      adminUser: req.user,
    })
    res.status(200).json({ status: 'ok', refund })
  }),
)

export default router
