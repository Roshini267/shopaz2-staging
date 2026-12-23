import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as orderService from '../services/order.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.use(requireAuth)

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await orderService.listOrders(req.user, req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const order = await orderService.getOrderById(req.params.id, req.user)
    res.status(200).json({ status: 'ok', order })
  }),
)

router.post(
  '/',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const result = await orderService.placeOrder({
      user: req.user,
      body: req.body,
      idempotencyKeyHeader: req.get('idempotency-key'),
    })
    res.status(result.idempotentReplay ? 200 : 201).json({ status: 'ok', ...result })
  }),
)

router.post(
  '/:id/cancel',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const order = await orderService.cancelOrder(req.params.id, req.user, req.body?.reason)
    res.status(200).json({ status: 'ok', order })
  }),
)

router.patch(
  '/:id/status',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const order = await orderService.transitionOrderStatus({
      orderId: req.params.id,
      nextStatus: req.body?.status,
      actor: req.user,
      note: req.body?.note,
    })
    res.status(200).json({ status: 'ok', order })
  }),
)

export default router
