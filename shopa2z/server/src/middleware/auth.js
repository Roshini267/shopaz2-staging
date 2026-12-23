import { env } from '../config/environment.js'
import { ACCOUNT_STATUS, ADMIN_ROLES } from '../constants/roles.js'
import { User } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { verifyAccessToken } from '../utils/tokens.js'

/**
 * Verifies the httpOnly JWT access cookie and loads the current user from MongoDB
 * so role changes, suspensions, or deletions take effect immediately.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[env.cookie.accessName]
  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.')
  }

  let payload
  try {
    payload = verifyAccessToken(token)
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Access token expired')
    }
    throw new ApiError(401, 'Invalid authentication token')
  }

  const user = await User.findById(payload.sub)
  if (!user) {
    throw new ApiError(401, 'Account no longer exists')
  }

  if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
    throw new ApiError(403, 'This account is suspended. Contact support to restore it.')
  }
  if (user.accountStatus === ACCOUNT_STATUS.DEACTIVATED) {
    throw new ApiError(403, 'This account has been deactivated.')
  }

  req.user = user
  req.auth = { familyId: payload.fid }
  next()
})

/** Optional auth: attaches req.user when a valid access cookie exists, otherwise proceeds as guest. */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[env.cookie.accessName]
  if (!token) return next()
  try {
    const payload = verifyAccessToken(token)
    const user = await User.findById(payload.sub)
    if (user && user.accountStatus !== ACCOUNT_STATUS.SUSPENDED && user.accountStatus !== ACCOUNT_STATUS.DEACTIVATED) {
      req.user = user
      req.auth = { familyId: payload.fid }
    }
  } catch {
    // Ignore invalid/expired token for public routes
  }
  return next()
})

/** Rejects accounts that are still pending verification (e.g. unverified sellers/farmers). */
export function requireActiveAccount(req, _res, next) {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'))
  }
  if (req.user.accountStatus === ACCOUNT_STATUS.PENDING_VERIFICATION) {
    return next(new ApiError(403, 'Your account is pending verification and cannot perform this action yet.'))
  }
  if (req.user.accountStatus !== ACCOUNT_STATUS.ACTIVE) {
    return next(new ApiError(403, 'Your account is not active.'))
  }
  return next()
}

/** Role-based authorization middleware. Never rely on frontend role checks alone. */
export function requireRole(...allowedRoles) {
  const allowed = new Set(allowedRoles.flat())
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'))
    }
    if (!allowed.has(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to access this resource'))
    }
    return next()
  }
}

/** Ownership enforcement helper; ADMIN and SUPER_ADMIN bypass ownership restriction. */
export function requireOwnership(getOwnerId) {
  return asyncHandler(async (req, _res, next) => {
    if (!req.user) throw new ApiError(401, 'Authentication required')
    if (ADMIN_ROLES.includes(req.user.role)) return next()

    const ownerId = await getOwnerId(req)
    if (!ownerId || String(ownerId) !== req.user._id.toString()) {
      throw new ApiError(403, 'You do not have permission to access this record')
    }
    return next()
  })
}
