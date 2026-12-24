import { Router } from 'express'
import { ADMIN_ROLES, ROLES } from '../constants/roles.js'
import { optionalAuth, requireActiveAccount, requireAuth, requireRole } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as productService from '../services/product.service.js'
import * as reviewService from '../services/review.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()
const MANAGERS = [ROLES.SELLER, ROLES.FARMER, ...ADMIN_ROLES]

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const data = await productService.listProducts(req.query, req.user || null)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const product = await productService.getProductById(req.params.id, req.user || null)
    res.status(200).json({ status: 'ok', product })
  }),
)

router.post(
  '/',
  requireAuth,
  requireRole(...MANAGERS),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const product = await productService.createProduct(req.body, req.user)
    res.status(201).json({ status: 'ok', product })
  }),
)

router.patch(
  '/:id',
  requireAuth,
  requireRole(...MANAGERS),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const product = await productService.updateProduct(req.params.id, req.body, req.user)
    res.status(200).json({ status: 'ok', product })
  }),
)

router.patch(
  '/:id/approval',
  requireAuth,
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const product = await productService.setProductApproval(req.params.id, req.body?.approvalStatus)
    res.status(200).json({ status: 'ok', product })
  }),
)

router.delete(
  '/:id',
  requireAuth,
  requireRole(...MANAGERS),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const result = await productService.deleteProduct(req.params.id, req.user)
    res.status(200).json({ status: 'ok', ...result })
  }),
)

// Variants & SKU sub-routes
router.get(
  '/:productId/variants',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const variants = await productService.listVariants(req.params.productId, req.user || null)
    res.status(200).json({ status: 'ok', items: variants })
  }),
)

router.post(
  '/:productId/variants',
  requireAuth,
  requireRole(...MANAGERS),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const variant = await productService.createVariant(req.params.productId, req.body, req.user)
    res.status(201).json({ status: 'ok', variant })
  }),
)

router.patch(
  '/:productId/variants/:variantId',
  requireAuth,
  requireRole(...MANAGERS),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const variant = await productService.updateVariant(req.params.productId, req.params.variantId, req.body, req.user)
    res.status(200).json({ status: 'ok', variant })
  }),
)

router.delete(
  '/:productId/variants/:variantId',
  requireAuth,
  requireRole(...MANAGERS),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const result = await productService.deleteVariant(req.params.productId, req.params.variantId, req.user)
    res.status(200).json({ status: 'ok', ...result })
  }),
)

// Product reviews sub-routes
router.get(
  '/:productId/reviews',
  asyncHandler(async (req, res) => {
    const data = await reviewService.listProductReviews(req.params.productId, req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.post(
  '/:productId/reviews',
  requireAuth,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const data = await reviewService.createOrUpdateReview(req.params.productId, req.body, req.user)
    res.status(201).json({ status: 'ok', ...data })
  }),
)

router.delete(
  '/:productId/reviews/:reviewId',
  requireAuth,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const data = await reviewService.deleteReview(req.params.productId, req.params.reviewId, req.user)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

export default router
