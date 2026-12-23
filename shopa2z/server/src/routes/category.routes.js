import { Router } from 'express'
import { ADMIN_ROLES } from '../constants/roles.js'
import { optionalAuth, requireActiveAccount, requireAuth, requireRole } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as categoryService from '../services/category.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()
const isAdmin = (req) => Boolean(req.user && ADMIN_ROLES.includes(req.user.role))

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const includeInactive = isAdmin(req) && req.query.includeInactive === 'true'
    const data = await categoryService.listCategories(req.query, includeInactive)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.get(
  '/slug/:slug',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const category = await categoryService.getCategoryBySlug(req.params.slug, isAdmin(req))
    res.status(200).json({ status: 'ok', category })
  }),
)

router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const category = await categoryService.getCategoryById(req.params.id, isAdmin(req))
    res.status(200).json({ status: 'ok', category })
  }),
)

router.post(
  '/',
  requireAuth,
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const category = await categoryService.createCategory(req.body)
    res.status(201).json({ status: 'ok', category })
  }),
)

router.patch(
  '/:id',
  requireAuth,
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const category = await categoryService.updateCategory(req.params.id, req.body)
    res.status(200).json({ status: 'ok', category })
  }),
)

router.delete(
  '/:id',
  requireAuth,
  requireRole(...ADMIN_ROLES),
  requireActiveAccount,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const result = await categoryService.deleteCategory(req.params.id, req.query.hard === 'true')
    res.status(200).json({ status: 'ok', ...result })
  }),
)

export default router
