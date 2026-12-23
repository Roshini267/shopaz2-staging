import crypto from 'node:crypto'
import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../../.env') })

const nodeEnv = process.env.NODE_ENV || 'development'
const isProduction = nodeEnv === 'production'
const isTest = nodeEnv === 'test'

let jwtAccessSecret = (process.env.JWT_ACCESS_SECRET || '').trim()
if (!jwtAccessSecret) {
  if (isProduction) {
    throw new Error('JWT_ACCESS_SECRET must be set in production environment.')
  }
  // Ephemeral CSPRNG fallback for local development/testing only — never a hardcoded secret.
  jwtAccessSecret = crypto.randomBytes(48).toString('hex')
  if (!isTest) {
    console.warn('[env] JWT_ACCESS_SECRET not set. Using a temporary random secret for this process.')
  }
}

const rawOrigins = process.env.CLIENT_URL || 'http://localhost:5173'
const clientOrigins = rawOrigins
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean)

const parseIntOr = (val, fallback) => {
  const n = Number.parseInt(String(val ?? ''), 10)
  return Number.isNaN(n) ? fallback : n
}

const cookieSecureEnv = (process.env.COOKIE_SECURE || '').trim().toLowerCase()
const cookieSecure = cookieSecureEnv ? cookieSecureEnv === 'true' : isProduction
const cookieSameSite = (process.env.COOKIE_SAMESITE || (isProduction ? 'strict' : 'lax')).trim().toLowerCase()

if (isProduction && cookieSameSite === 'none' && !cookieSecure) {
  throw new Error('COOKIE_SECURE must be true when COOKIE_SAMESITE=none in production.')
}

const paymentProvider = (process.env.PAYMENT_PROVIDER || 'demo').trim().toLowerCase()

export const env = {
  port: parseIntOr(process.env.PORT, 5000),
  nodeEnv,
  isProduction,
  isTest,
  mongoUri: (process.env.MONGODB_URI || '').trim(),
  clientOrigins,
  apiPrefix: '/api/v1',
  auth: {
    jwtAccessSecret,
    jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    accessCookieMaxAgeMs: parseIntOr(process.env.ACCESS_COOKIE_MAX_AGE_MS, 15 * 60 * 1000),
    refreshTokenTtlDays: parseIntOr(process.env.REFRESH_TOKEN_TTL_DAYS, 7),
    resetTokenTtlMinutes: parseIntOr(process.env.RESET_TOKEN_TTL_MINUTES, 30),
    bcryptRounds: parseIntOr(process.env.BCRYPT_ROUNDS, isTest ? 4 : 12),
    exposeDevResetToken: !isProduction,
  },
  cookie: {
    accessName: 'shopez_access',
    refreshName: 'shopez_refresh',
    csrfName: 'shopez_csrf',
    domain: (process.env.COOKIE_DOMAIN || '').trim() || undefined,
    secure: cookieSecure,
    sameSite: cookieSameSite,
  },
  payment: {
    provider: paymentProvider,
    razorpayKeyId: (process.env.RAZORPAY_KEY_ID || '').trim(),
    razorpayKeySecret: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
    razorpayWebhookSecret: (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim(),
  },
  comms: {
    emailProvider: (process.env.EMAIL_PROVIDER || 'none').trim().toLowerCase(),
    emailFrom: (process.env.EMAIL_FROM || '').trim(),
    smtpHost: (process.env.SMTP_HOST || '').trim(),
    smtpPort: parseIntOr(process.env.SMTP_PORT, 587),
    smtpUser: (process.env.SMTP_USER || '').trim(),
    smtpPass: (process.env.SMTP_PASS || '').trim(),
    resendApiKey: (process.env.RESEND_API_KEY || '').trim(),
    smsProvider: (process.env.SMS_PROVIDER || 'none').trim().toLowerCase(),
    whatsappProvider: (process.env.WHATSAPP_PROVIDER || 'none').trim().toLowerCase(),
  },
  storage: {
    driver: (process.env.STORAGE_DRIVER || 'local').trim().toLowerCase(),
    cloudinaryCloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    cloudinaryApiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    cloudinaryApiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
    s3Bucket: (process.env.S3_BUCKET || '').trim(),
    s3Region: (process.env.S3_REGION || '').trim(),
    s3Endpoint: (process.env.S3_ENDPOINT || '').trim(),
  },
  rateLimit: {
    windowMs: 15 * 60 * 1000,
    max: isProduction ? 200 : 1000,
    authWindowMs: 15 * 60 * 1000,
    authMax: isProduction ? 10 : isTest ? 500 : 50,
  },
  mongo: {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    maxPoolSize: parseIntOr(process.env.MONGO_MAX_POOL_SIZE, 20),
    minPoolSize: parseIntOr(process.env.MONGO_MIN_POOL_SIZE, 2),
    maxIdleTimeMS: 30000,
  },
}
