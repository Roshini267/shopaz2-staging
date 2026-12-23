import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as notificationService from '../services/notification.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.use(requireAuth)

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await notificationService.listNotifications(req.user._id, req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.patch(
  '/read-all',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const result = await notificationService.markAllNotificationsRead(req.user._id)
    res.status(200).json({ status: 'ok', ...result })
  }),
)

router.patch(
  '/:id/read',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const notification = await notificationService.markNotificationRead(req.user._id, req.params.id)
    res.status(200).json({ status: 'ok', notification })
  }),
)

export default router
