import { DEMO_PASSWORD } from '@/data/users'
import { adaptUser } from './adapters'
import { USE_MOCK, call, http } from './apiClient'
import { db, newId, now } from './mockDb'

/**
 * DEMO AUTH (when VITE_USE_MOCK !== 'false'). Not secure and not meant for production.
 * When VITE_USE_MOCK=false, all auth calls hit /api/v1/auth/* backed by bcrypt,
 * JWT httpOnly cookies, refresh-token rotation, and CSRF protection.
 */
const checksum = (text) => {
  let h = 2166136261
  for (const ch of `a2z:${text}`) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  return (h >>> 0).toString(36)
}
const DEMO_CHECK = checksum(DEMO_PASSWORD)
export const DEMO_OTP = '246810'

const publicUser = ({ check: _check, ...user }) => user
const byIdentifier = (id) => db.all('users').find((u) => u.email.toLowerCase() === id.trim().toLowerCase() || u.phone === id.trim())

export const authService = {
  login: async ({ identifier, password }) => {
    const res = await call(() => {
      const user = byIdentifier(identifier)
      if (!user || (user.check ?? DEMO_CHECK) !== checksum(password)) throw new Error('That email or mobile number and password do not match')
      if (user.status === 'Suspended') throw new Error('This account is suspended. Contact support to restore it.')
      return publicUser(user)
    }, '/auth/login', { method: 'POST', body: { identifier, password } })
    return USE_MOCK ? res : adaptUser(res.user)
  },

  register: async ({ name, fullName, email, phone, password, role }) => {
    const res = await call(() => {
      if (byIdentifier(email)) throw new Error('An account with this email already exists. Try logging in.')
      if (byIdentifier(phone)) throw new Error('An account with this mobile number already exists. Try logging in.')
      const user = db.insert('users', { id: newId('USR'), name: (fullName ?? name).trim(), email: email.trim(), phone, role: 'customer', status: 'Active', joined: now(), addresses: [], check: checksum(password) })
      db.insert('rewards', { id: newId('RWD'), userId: user.id, label: 'Welcome bonus', points: 100, date: now() })
      return publicUser(user)
    }, '/auth/register', { method: 'POST', body: { fullName: fullName ?? name, email, phone, password, ...(role ? { role } : {}) } })
    return USE_MOCK ? res : adaptUser(res.user)
  },

  refresh: async () => {
    if (USE_MOCK) return null
    const res = await http('/auth/refresh', { method: 'POST' })
    return adaptUser(res.user)
  },

  requestOtp: (identifier) => call(() => {
    if (!byIdentifier(identifier)) throw new Error('We could not find an account with those details')
    return { sent: true }
  }, '/auth/forgot-password', { method: 'POST', body: { identifier } }),

  verifyOtp: (identifier, otp) => call(() => {
    if (otp !== DEMO_OTP) throw new Error('That code is not correct. Check it and try again.')
    return { verified: true }
  }, '/auth/otp/verify', { method: 'POST', body: { identifier, otp } }),

  resetPassword: (identifierOrToken, password) => call(() => {
    const user = byIdentifier(identifierOrToken)
    if (!user) throw new Error('Start again from Forgot password')
    db.update('users', user.id, { check: checksum(password) })
    return { done: true }
  }, '/auth/reset-password', { method: 'POST', body: { token: identifierOrToken, password } }),

  me: async (id) => {
    const res = await call(() => {
      const user = db.find('users', id)
      if (!user || user.status === 'Suspended') throw new Error('Session expired')
      return publicUser(user)
    }, '/auth/me')
    return USE_MOCK ? res : adaptUser(res.user)
  },

  updateProfile: (id, patch) => call(() => {
    const clash = db.all('users').some((u) => u.id !== id && ((patch.email && u.email.toLowerCase() === patch.email.toLowerCase()) || (patch.phone && u.phone === patch.phone)))
    if (clash) throw new Error('Another account already uses this email or mobile number')
    return publicUser(db.update('users', id, patch))
  }, `/users/${id}`, { method: 'PATCH', body: patch }),

  logout: () => call(() => ({ done: true }), '/auth/logout', { method: 'POST' }),
}
