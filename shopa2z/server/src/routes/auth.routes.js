import { Router } from 'express'
import * as authController from '../controllers/auth.controller.js'
import { requireAuth } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import { authLimiter } from '../middleware/rateLimiters.js'

const router = Router()

router.get('/csrf', authController.getCsrf)
router.post('/register', authLimiter, authController.register)
router.post('/login', authLimiter, authController.login)
router.post('/refresh', verifyCsrf, authController.refresh)
router.post('/logout', verifyCsrf, authController.logout)
router.get('/me', requireAuth, authController.me)
router.post('/forgot-password', authLimiter, authController.forgotPassword)
router.post('/reset-password', authLimiter, authController.resetPassword)

export default router
