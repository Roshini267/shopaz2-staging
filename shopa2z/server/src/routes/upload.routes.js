import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import {
  deleteUploadedImage,
  imageUploadMiddleware,
  listMyUploads,
  replaceUploadedImage,
  saveUploadedImages,
} from '../services/storage.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.use(requireAuth)

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const items = await listMyUploads(req.user, req.query)
    res.status(200).json({ status: 'ok', items })
  }),
)

router.post(
  '/',
  verifyCsrf,
  imageUploadMiddleware.array('images', 6),
  asyncHandler(async (req, res) => {
    const files = await saveUploadedImages({
      files: req.files,
      user: req.user,
      purpose: req.body?.purpose || 'PRODUCT_IMAGE',
      productId: req.body?.productId || null,
    })
    res.status(201).json({ status: 'ok', files })
  }),
)

router.put(
  '/:id',
  verifyCsrf,
  imageUploadMiddleware.single('image'),
  asyncHandler(async (req, res) => {
    const file = await replaceUploadedImage({
      fileId: req.params.id,
      file: req.file,
      user: req.user,
    })
    res.status(200).json({ status: 'ok', file })
  }),
)

router.delete(
  '/:id',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const result = await deleteUploadedImage({ fileId: req.params.id, user: req.user })
    res.status(200).json({ status: 'ok', ...result })
  }),
)

export default router
