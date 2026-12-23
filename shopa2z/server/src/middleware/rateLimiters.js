import rateLimit from 'express-rate-limit'
import { env } from '../config/environment.js'

export const authLimiter = rateLimit({
  windowMs: env.rateLimit.authWindowMs,
  max: env.rateLimit.authMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: false,
  message: {
    status: 'error',
    message: 'Too many authentication attempts. Please try again later.',
  },
})
