import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as cartService from '../services/cart.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.use(requireAuth)

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const cart = await cartService.getCart(req.user._id)
    res.status(200).json({ status: 'ok', cart })
  }),
)

router.post(
  '/items',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const cart = await cartService.addCartItem(req.user._id, req.body || {})
    res.status(200).json({ status: 'ok', cart })
  }),
)

router.patch(
  '/items/:variantId',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const cart = await cartService.updateCartItemQty(req.user._id, req.params.variantId, req.body?.quantity)
    res.status(200).json({ status: 'ok', cart })
  }),
)

router.delete(
  '/items/:variantId',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const cart = await cartService.removeCartItem(req.user._id, req.params.variantId)
    res.status(200).json({ status: 'ok', cart })
  }),
)

router.delete(
  '/',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const cart = await cartService.clearCart(req.user._id)
    res.status(200).json({ status: 'ok', cart })
  }),
)

export default router
