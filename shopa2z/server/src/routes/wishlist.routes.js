import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as wishlistService from '../services/wishlist.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.use(requireAuth)

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const wishlist = await wishlistService.getWishlist(req.user._id)
    res.status(200).json({ status: 'ok', ...wishlist })
  }),
)

router.get(
  '/check/:productId',
  asyncHandler(async (req, res) => {
    const result = await wishlistService.isWishlisted(req.user._id, req.params.productId)
    res.status(200).json({ status: 'ok', ...result })
  }),
)

router.post(
  '/items',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const wishlist = await wishlistService.addToWishlist(req.user._id, req.body?.productId)
    res.status(200).json({ status: 'ok', ...wishlist })
  }),
)

router.delete(
  '/items/:productId',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const wishlist = await wishlistService.removeFromWishlist(req.user._id, req.params.productId)
    res.status(200).json({ status: 'ok', ...wishlist })
  }),
)

router.delete(
  '/',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const wishlist = await wishlistService.clearWishlist(req.user._id)
    res.status(200).json({ status: 'ok', ...wishlist })
  }),
)

export default router
