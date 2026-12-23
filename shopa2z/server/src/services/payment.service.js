import crypto from 'node:crypto'
import { env } from '../config/environment.js'
import { ApiError } from '../utils/ApiError.js'

/**
 * Payment gateway readiness adapter.
 *
 * ACTIVE MODE:
 * - Default (`PAYMENT_PROVIDER=demo`): Orders, refunds, and payouts operate in clearly
 *   labelled DEMO mode (`DEMO_PAID`, `DEMO_REFUND`, `isDemoPayout: true`).
 * - Live Razorpay mode is NOT activated until `PAYMENT_PROVIDER=razorpay` and real
 *   credentials (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`)
 *   are provisioned and approved.
 */
export function getPaymentStatus() {
  const provider = env.payment.provider || 'demo'
  const razorpayConfigured = Boolean(
    env.payment.razorpayKeyId &&
    env.payment.razorpayKeySecret &&
    env.payment.razorpayWebhookSecret,
  )
  return {
    provider,
    mode: provider === 'razorpay' && razorpayConfigured ? 'live_configured' : 'demo',
    configured: provider === 'demo' ? true : razorpayConfigured,
    webhookConfigured: Boolean(env.payment.razorpayWebhookSecret),
  }
}

/**
 * Constant-time HMAC-SHA256 verification helper for Razorpay checkout signatures.
 * Formula: HMAC_SHA256(orderId + '|' + paymentId, RAZORPAY_KEY_SECRET)
 */
export function verifyRazorpayPaymentSignature({ orderId, paymentId, signature }) {
  const secret = env.payment.razorpayKeySecret
  if (!secret) {
    throw new ApiError(503, 'Razorpay credentials are not configured in this environment')
  }
  if (!orderId || !paymentId || !signature) return false
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex')
  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(String(signature), 'utf8')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

/**
 * Constant-time HMAC-SHA256 verification helper for Razorpay webhook payloads.
 * Pass the raw UTF-8 request body buffer/string and `X-Razorpay-Signature` header.
 */
export function verifyRazorpayWebhookSignature(rawBody, headerSignature) {
  const secret = env.payment.razorpayWebhookSecret
  if (!secret) {
    throw new ApiError(503, 'Razorpay webhook secret is not configured in this environment')
  }
  if (!rawBody || !headerSignature) return false
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex')
  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(String(headerSignature), 'utf8')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

/**
 * Placeholder for creating a live Razorpay order once approved.
 * Intentionally rejects while running in demo/unconfigured mode.
 */
export async function createGatewayOrder() {
  const status = getPaymentStatus()
  if (status.mode !== 'live_configured') {
    throw new ApiError(501, 'Live payment gateway is disabled. Application is operating in DEMO payment mode.')
  }
  throw new ApiError(501, 'Install the Razorpay SDK and wire live order creation after credentials are approved.')
}
