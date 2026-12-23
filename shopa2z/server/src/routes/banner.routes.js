import { Router } from 'express'
import * as governanceService from '../services/governance.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

// Public active & scheduled banners (safe read-only; no admin metadata leaked)
router.get(
  '/active',
  asyncHandler(async (req, res) => {
    const items = await governanceService.listBanners(req.query, true)
    res.status(200).json({ status: 'ok', items })
  }),
)

export default router
