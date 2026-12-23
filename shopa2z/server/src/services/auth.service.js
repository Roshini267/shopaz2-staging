import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import { env } from '../config/environment.js'
import {
  ACCOUNT_STATUS,
  PUBLIC_REGISTRATION_ROLES,
  ROLES,
  normalizeRole,
} from '../constants/roles.js'
import { PasswordResetToken } from '../models/PasswordResetToken.js'
import { RefreshToken } from '../models/RefreshToken.js'
import { User } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'
import {
  generateCsrfToken,
  generateOpaqueToken,
  sha256,
  signAccessToken,
} from '../utils/tokens.js'
import {
  parseIdentifier,
  validateEmail,
  validateFullName,
  validatePassword,
  validatePhone,
} from '../utils/validation.js'

const BLOCKED_STATUSES = new Set([ACCOUNT_STATUS.SUSPENDED, ACCOUNT_STATUS.DEACTIVATED])

function refreshExpiryDate() {
  return new Date(Date.now() + env.auth.refreshTokenTtlDays * 24 * 60 * 60 * 1000)
}

function resetExpiryDate() {
  return new Date(Date.now() + env.auth.resetTokenTtlMinutes * 60 * 1000)
}

async function issueSession(user, meta = {}, existingFamilyId = null) {
  const familyId = existingFamilyId || crypto.randomUUID()
  const rawRefresh = generateOpaqueToken(48)
  const tokenHash = sha256(rawRefresh)
  const refreshExpiresAt = refreshExpiryDate()

  await RefreshToken.create({
    userId: user._id,
    tokenHash,
    familyId,
    expiresAt: refreshExpiresAt,
    userAgent: String(meta.userAgent || '').slice(0, 300),
    ipAddress: String(meta.ipAddress || '').slice(0, 64),
  })

  const accessToken = signAccessToken({ userId: user._id, role: user.role, familyId })
  const csrfToken = generateCsrfToken()

  return {
    accessToken,
    refreshToken: rawRefresh,
    csrfToken,
    refreshExpiresAt,
    tokenHash,
    familyId,
  }
}

export async function registerUser(input, meta = {}) {
  const fullName = validateFullName(input.fullName ?? input.name)
  const email = validateEmail(input.email)
  const phone = validatePhone(input.phone)
  if (!email && !phone) {
    throw new ApiError(400, 'Either an email address or a mobile number is required')
  }
  const password = validatePassword(input.password)

  const requestedRole = input.role ? normalizeRole(input.role) : ROLES.CUSTOMER
  if (!PUBLIC_REGISTRATION_ROLES.includes(requestedRole)) {
    throw new ApiError(403, `Self-registration is not allowed for role: ${requestedRole}`)
  }

  // Enforce uniqueness cleanly before insert
  if (email && (await User.exists({ email }))) {
    throw new ApiError(409, 'An account with this email already exists.')
  }
  if (phone && (await User.exists({ phone }))) {
    throw new ApiError(409, 'An account with this mobile number already exists.')
  }

  const passwordHash = await bcrypt.hash(password, env.auth.bcryptRounds)
  // Sellers and farmers start pending admin verification
  const accountStatus =
    requestedRole === ROLES.SELLER || requestedRole === ROLES.FARMER
      ? ACCOUNT_STATUS.PENDING_VERIFICATION
      : ACCOUNT_STATUS.ACTIVE

  const user = await User.create({
    fullName,
    email,
    phone,
    passwordHash,
    role: requestedRole,
    accountStatus,
    business: input.business ? String(input.business).trim().slice(0, 120) : undefined,
    village: input.village ? String(input.village).trim().slice(0, 100) : undefined,
    district: input.district ? String(input.district).trim().slice(0, 100) : undefined,
    city: input.city ? String(input.city).trim().slice(0, 100) : undefined,
    state: input.state ? String(input.state).trim().slice(0, 100) : undefined,
    lastLoginAt: new Date(),
  })

  const session = await issueSession(user, meta)
  return { user: user.toPublicJSON(), session }
}

/** Admin-only provisioning for DELIVERY_PARTNER, ADMIN, SUPER_ADMIN, or pre-verified accounts. */
export async function provisionUser(actor, input) {
  const fullName = validateFullName(input.fullName ?? input.name)
  const email = validateEmail(input.email)
  const phone = validatePhone(input.phone)
  if (!email && !phone) {
    throw new ApiError(400, 'Either an email address or a mobile number is required')
  }
  const password = validatePassword(input.password)
  const role = normalizeRole(input.role)

  if ([ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(role) && actor.role !== ROLES.SUPER_ADMIN) {
    throw new ApiError(403, 'Only a Super Admin can create administrator accounts')
  }

  if (email && (await User.exists({ email }))) {
    throw new ApiError(409, 'An account with this email already exists.')
  }
  if (phone && (await User.exists({ phone }))) {
    throw new ApiError(409, 'An account with this mobile number already exists.')
  }

  const passwordHash = await bcrypt.hash(password, env.auth.bcryptRounds)
  const user = await User.create({
    fullName,
    email,
    phone,
    passwordHash,
    role,
    accountStatus: input.accountStatus || ACCOUNT_STATUS.ACTIVE,
    city: input.city ? String(input.city).trim().slice(0, 100) : undefined,
    business: input.business ? String(input.business).trim().slice(0, 120) : undefined,
  })

  return user.toPublicJSON()
}

export async function loginUser(input, meta = {}) {
  const identifier = input.identifier ?? input.email ?? input.phone
  if (!identifier || !input.password) {
    throw new ApiError(400, 'Email or mobile number and password are required')
  }
  const query = parseIdentifier(identifier)

  const user = await User.findOne(query).select('+passwordHash')
  if (!user) {
    throw new ApiError(401, 'Invalid email/mobile number or password')
  }

  const matched = await bcrypt.compare(String(input.password), user.passwordHash)
  if (!matched) {
    throw new ApiError(401, 'Invalid email/mobile number or password')
  }

  if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
    throw new ApiError(403, 'This account is suspended. Contact support to restore it.')
  }
  if (user.accountStatus === ACCOUNT_STATUS.DEACTIVATED) {
    throw new ApiError(403, 'This account has been deactivated.')
  }

  user.lastLoginAt = new Date()
  await user.save()

  const session = await issueSession(user, meta)
  return { user: user.toPublicJSON(), session }
}

export async function refreshSession(rawRefreshToken, meta = {}) {
  if (!rawRefreshToken) {
    throw new ApiError(401, 'Refresh token missing')
  }

  const tokenHash = sha256(rawRefreshToken)
  const stored = await RefreshToken.findOne({ tokenHash })
  if (!stored) {
    throw new ApiError(401, 'Invalid refresh token')
  }

  // Token reuse detection: revoke the entire family immediately if a previously rotated token is replayed.
  if (stored.revokedAt) {
    await RefreshToken.updateMany(
      { familyId: stored.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    )
    throw new ApiError(401, 'Refresh token has already been used. Please log in again.')
  }

  if (stored.expiresAt.getTime() <= Date.now()) {
    stored.revokedAt = new Date()
    await stored.save()
    throw new ApiError(401, 'Refresh token expired. Please log in again.')
  }

  const user = await User.findById(stored.userId)
  if (!user || BLOCKED_STATUSES.has(user.accountStatus)) {
    await RefreshToken.updateMany(
      { familyId: stored.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    )
    throw new ApiError(user ? 403 : 401, user ? 'This account is not active.' : 'Account no longer exists')
  }

  const session = await issueSession(user, meta, stored.familyId)

  stored.revokedAt = new Date()
  stored.replacedByHash = session.tokenHash
  await stored.save()

  return { user: user.toPublicJSON(), session }
}

export async function logoutSession(rawRefreshToken, familyId = null) {
  if (rawRefreshToken) {
    const tokenHash = sha256(rawRefreshToken)
    const stored = await RefreshToken.findOne({ tokenHash })
    if (stored) {
      await RefreshToken.updateMany(
        { familyId: stored.familyId, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      )
      return
    }
  }
  if (familyId) {
    await RefreshToken.updateMany(
      { familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    )
  }
}

export async function requestPasswordReset(input) {
  const identifier = input.identifier ?? input.email ?? input.phone
  if (!identifier) {
    throw new ApiError(400, 'Email or mobile number is required')
  }
  const query = parseIdentifier(identifier)

  const genericMessage =
    'If an account exists for those details, password reset instructions have been prepared.'

  const user = await User.findOne(query)
  if (!user || BLOCKED_STATUSES.has(user.accountStatus)) {
    return { message: genericMessage }
  }

  // Invalidate any previous unused reset tokens for this user
  await PasswordResetToken.updateMany(
    { userId: user._id, usedAt: null },
    { $set: { usedAt: new Date() } },
  )

  const rawToken = generateOpaqueToken(32)
  await PasswordResetToken.create({
    userId: user._id,
    tokenHash: sha256(rawToken),
    expiresAt: resetExpiryDate(),
  })

  if (env.auth.exposeDevResetToken) {
    if (!env.isTest) {
      console.warn(`[auth] DEV ONLY password reset token (no email provider configured): ${rawToken}`)
    }
    return {
      message: genericMessage,
      delivery: 'development-console',
      devResetToken: rawToken,
      expiresInMinutes: env.auth.resetTokenTtlMinutes,
    }
  }

  return { message: genericMessage }
}

export async function resetPassword({ token, password }) {
  if (!token || typeof token !== 'string') {
    throw new ApiError(400, 'Reset token is required')
  }
  const validPassword = validatePassword(password)

  const tokenHash = sha256(token.trim())
  const record = await PasswordResetToken.findOne({ tokenHash })

  if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) {
    throw new ApiError(400, 'Invalid or expired password reset token')
  }

  const user = await User.findById(record.userId)
  if (!user || BLOCKED_STATUSES.has(user.accountStatus)) {
    throw new ApiError(403, 'This account cannot reset its password right now')
  }

  user.passwordHash = await bcrypt.hash(validPassword, env.auth.bcryptRounds)
  await user.save()

  record.usedAt = new Date()
  await record.save()

  // Revoke all active refresh sessions so stolen tokens stop working immediately
  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  )

  return { message: 'Password reset successful. Please log in with your new password.' }
}
