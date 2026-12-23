import { Router } from 'express'
import { ADMIN_ROLES, ROLES } from '../constants/roles.js'
import { requireActiveAccount, requireAuth, requireRole } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as returnService from '../services/return.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()
const REVIEWERS = [ROLES.SELLER, ROLES.FARMER, ...ADMIN_ROLES]

router.use(requireAuth)

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await returnService.listReturns(req.user, req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const returnRequest = await returnService.getReturnById(req.params.id, req.user)
    res.status(200).json({ status: 'ok', returnRequest })
  }),
)

router.post(
  '/',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const returnRequest = await returnService.createReturnRequest({ user: req.user, body: req.body })
    res.status(201).json({ status: 'ok', returnRequest })
  }),
)

router.post(
  '/:id/approve',
  requireRole(...REVIEWERS),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const returnRequest = await returnService.approveReturn({
      returnId: req.params.id,
      actor: req.user,
      remarks: req.body?.remarks,
      pickupPartnerId: req.body?.pickupPartnerId || null,
    })
    res.status(200).json({ status: 'ok', returnRequest })
  }),
)

router.post(
  '/:id/reject',
  requireRole(...REVIEWERS),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const returnRequest = await returnService.rejectReturn({
      returnId: req.params.id,
      actor: req.user,
      remarks: req.body?.remarks,
    })
    res.status(200).json({ status: 'ok', returnRequest })
  }),
)

router.post(
  '/:id/pickup',
  requireRole(ROLES.DELIVERY_PARTNER, ...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const returnRequest = await returnService.markReturnPickedUp({
      returnId: req.params.id,
      actor: req.user,
      note: req.body?.note,
    })
    res.status(200).json({ status: 'ok', returnRequest })
  }),
)

router.post(
  '/:id/inspect',
  requireRole(...REVIEWERS),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const data = await returnService.inspectReturn({
      returnId: req.params.id,
      actor: req.user,
      condition: req.body?.condition,
      remarks: req.body?.remarks,
      approveRefund: req.body?.approveRefund !== undefined ? Boolean(req.body.approveRefund) : true,
    })
    res.status(200).json({ status: 'ok', ...data })
  }),
)

export default router
