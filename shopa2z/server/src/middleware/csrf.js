import crypto from 'node:crypto'
import { env } from '../config/environment.js'
import { ApiError } from '../utils/ApiError.js'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

function timingSafeMatch(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

/**
 * Double-submit CSRF protection for cookie-authenticated state-changing requests.
 * Requires `X-CSRF-Token` header to match `shopez_csrf` cookie when session cookies are present.
 */
export function verifyCsrf(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next()

  const hasAuthCookie = Boolean(
    req.cookies?.[env.cookie.accessName] || req.cookies?.[env.cookie.refreshName],
  )
  if (!hasAuthCookie) return next()

  const cookieToken = req.cookies?.[env.cookie.csrfName]
  const headerToken = req.get('x-csrf-token')

  if (!timingSafeMatch(cookieToken, headerToken)) {
    return next(new ApiError(403, 'Invalid or missing CSRF token'))
  }

  return next()
}
