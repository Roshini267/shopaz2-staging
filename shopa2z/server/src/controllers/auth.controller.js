import { env } from '../config/environment.js'
import { ADMIN_ROLES } from '../constants/roles.js'
import { logAdminAction } from '../services/audit.service.js'
import * as authService from '../services/auth.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { clearAuthCookies, generateCsrfToken, setAuthCookies, baseCookieOptions } from '../utils/tokens.js'

const requestMeta = (req) => ({
  userAgent: req.get('user-agent') || '',
  ipAddress: req.ip || '',
})

export const getCsrf = asyncHandler(async (req, res) => {
  const existing = req.cookies?.[env.cookie.csrfName]
  const csrfToken = existing || generateCsrfToken()
  if (!existing) {
    res.cookie(env.cookie.csrfName, csrfToken, {
      ...baseCookieOptions(),
      httpOnly: false,
      path: '/',
      maxAge: env.auth.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
    })
  }
  res.status(200).json({ csrfToken })
})

export const register = asyncHandler(async (req, res) => {
  const { user, session } = await authService.registerUser(req.body || {}, requestMeta(req))
  setAuthCookies(res, session)
  res.status(201).json({
    status: 'ok',
    message:
      user.accountStatus === 'PENDING_VERIFICATION'
        ? 'Account created and pending administrator verification.'
        : 'Account created successfully.',
    user,
    csrfToken: session.csrfToken,
  })
})

export const login = asyncHandler(async (req, res) => {
  const { user, session } = await authService.loginUser(req.body || {}, requestMeta(req))
  setAuthCookies(res, session)
  if (ADMIN_ROLES.includes(user.role)) {
    await logAdminAction({
      performedBy: user.id,
      action: 'ADMIN_LOGIN',
      resourceType: 'USER',
      resourceId: user.id,
      req,
    })
  }
  res.status(200).json({
    status: 'ok',
    user,
    csrfToken: session.csrfToken,
  })
})

export const logout = asyncHandler(async (req, res) => {
  const rawRefresh = req.cookies?.[env.cookie.refreshName]
  await authService.logoutSession(rawRefresh, req.auth?.familyId || null)
  clearAuthCookies(res)
  res.status(200).json({ status: 'ok', message: 'Logged out successfully.' })
})

export const refresh = asyncHandler(async (req, res) => {
  const rawRefresh = req.cookies?.[env.cookie.refreshName]
  try {
    const { user, session } = await authService.refreshSession(rawRefresh, requestMeta(req))
    setAuthCookies(res, session)
    res.status(200).json({
      status: 'ok',
      user,
      csrfToken: session.csrfToken,
    })
  } catch (err) {
    clearAuthCookies(res)
    throw err
  }
})

export const me = asyncHandler(async (req, res) => {
  res.status(200).json({
    status: 'ok',
    user: req.user.toPublicJSON(),
  })
})

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body || {})
  res.status(200).json({ status: 'ok', ...result })
})

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body || {})
  clearAuthCookies(res)
  res.status(200).json({ status: 'ok', ...result })
})
