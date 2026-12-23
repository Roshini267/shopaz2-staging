import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import { env } from '../config/environment.js'

export function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex')
}

export function generateOpaqueToken(bytes = 48) {
  return crypto.randomBytes(bytes).toString('base64url')
}

export function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex')
}

export function signAccessToken({ userId, role, familyId }) {
  return jwt.sign(
    { sub: String(userId), role, fid: familyId },
    env.auth.jwtAccessSecret,
    { expiresIn: env.auth.jwtAccessExpiresIn },
  )
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.auth.jwtAccessSecret)
}

export function baseCookieOptions() {
  const opts = {
    sameSite: env.cookie.sameSite,
    secure: env.cookie.secure,
  }
  if (env.cookie.domain) opts.domain = env.cookie.domain
  return opts
}

export function setAuthCookies(res, { accessToken, refreshToken, csrfToken, refreshExpiresAt }) {
  const base = baseCookieOptions()

  res.cookie(env.cookie.accessName, accessToken, {
    ...base,
    httpOnly: true,
    path: env.apiPrefix,
    maxAge: env.auth.accessCookieMaxAgeMs,
  })

  res.cookie(env.cookie.refreshName, refreshToken, {
    ...base,
    httpOnly: true,
    path: `${env.apiPrefix}/auth`,
    maxAge: Math.max(0, refreshExpiresAt.getTime() - Date.now()),
  })

  res.cookie(env.cookie.csrfName, csrfToken, {
    ...base,
    httpOnly: false, // readable by JS for double-submit CSRF header
    path: '/',
    maxAge: Math.max(0, refreshExpiresAt.getTime() - Date.now()),
  })
}

export function clearAuthCookies(res) {
  const base = baseCookieOptions()
  res.clearCookie(env.cookie.accessName, { ...base, httpOnly: true, path: env.apiPrefix })
  res.clearCookie(env.cookie.refreshName, { ...base, httpOnly: true, path: `${env.apiPrefix}/auth` })
  res.clearCookie(env.cookie.csrfName, { ...base, httpOnly: false, path: '/' })
}
