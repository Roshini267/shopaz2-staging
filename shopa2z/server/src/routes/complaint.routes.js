import { Router } from 'express'
import { ADMIN_ROLES } from '../constants/roles.js'
import { requireActiveAccount, requireAuth, requireRole } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as complaintService from '../services/complaint.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.post(
  '/',
  requireAuth,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const complaint = await complaintService.createComplaint(req.body, req.user)
    res.status(201).json({ status: 'ok', complaint })
  }),
)

router.get(
  '/my',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = await complaintService.listMyComplaints(req.user, req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.get(
  '/',
  requireAuth,
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  asyncHandler(async (req, res) => {
    const data = await complaintService.listAllComplaints(req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.patch(
  '/:id',
  requireAuth,
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const complaint = await complaintService.updateComplaint(req.params.id, req.body, req.user)
    res.status(200).json({ status: 'ok', complaint })
  }),
)

export default router
