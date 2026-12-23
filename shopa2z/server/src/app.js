import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import { env } from './config/environment.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFound } from './middleware/notFound.js'
import { requestLogger } from './middleware/requestLogger.js'
import { sanitizeInput } from './middleware/sanitizeInput.js'
import apiV1Routes from './routes/index.js'
import { UPLOADS_ROOT } from './services/storage.service.js'
import { ApiError } from './utils/ApiError.js'

const app = express()

app.disable('x-powered-by')
if (env.isProduction) {
  app.set('trust proxy', 1)
}

// Security headers
app.use(helmet())

// Request logging (placed before CORS so rejected origins are also logged)
app.use(requestLogger)

// Cookie parser for httpOnly auth cookies and double-submit CSRF cookie
app.use(cookieParser())

// CORS configuration (supports credentials for httpOnly session cookies)
const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser clients (curl, server-to-server, health checks)
    if (!origin) return callback(null, true)
    const normalized = origin.replace(/\/+$/, '')
    if (env.clientOrigins.includes(normalized)) {
      return callback(null, true)
    }
    return callback(new ApiError(403, `Origin not allowed by CORS: ${origin}`))
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'Idempotency-Key'],
}
app.use(cors(corsOptions))

// Global rate limiting for API routes
const limiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many requests, please try again later.',
  },
})
app.use(env.apiPrefix, limiter)

// Body parsers & NoSQL/prototype-pollution input sanitizer
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))
app.use(sanitizeInput)

// Serve local uploaded images safely (development storage driver)
app.use(
  '/uploads',
  express.static(UPLOADS_ROOT, {
    dotfiles: 'ignore',
    index: false,
    setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Cache-Control', 'public, max-age=86400')
    },
  }),
)

// API v1 routes
app.use(env.apiPrefix, apiV1Routes)

// 404 and centralized error handling
app.use(notFound)
app.use(errorHandler)

export default app
