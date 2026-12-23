import { ApiError } from './ApiError.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^[6-9]\d{9}$/

export function validateEmail(email) {
  if (!email) return undefined
  const trimmed = String(email).trim().toLowerCase()
  if (!EMAIL_RE.test(trimmed)) {
    throw new ApiError(400, 'Please provide a valid email address')
  }
  return trimmed
}

export function validatePhone(phone) {
  if (!phone) return undefined
  const trimmed = String(phone).trim()
  if (!PHONE_RE.test(trimmed)) {
    throw new ApiError(400, 'Please provide a valid 10-digit mobile number')
  }
  return trimmed
}

export function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters long')
  }
  if (password.length > 128) {
    throw new ApiError(400, 'Password must be at most 128 characters long')
  }
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    throw new ApiError(400, 'Password must include at least one letter and one number')
  }
  return password
}

export function validateFullName(name) {
  const trimmed = String(name ?? '').trim()
  if (trimmed.length < 2 || trimmed.length > 100) {
    throw new ApiError(400, 'Full name must be between 2 and 100 characters')
  }
  return trimmed
}

export function parseIdentifier(identifier) {
  const raw = String(identifier ?? '').trim()
  if (!raw) throw new ApiError(400, 'Email or mobile number is required')
  if (EMAIL_RE.test(raw.toLowerCase())) return { email: raw.toLowerCase() }
  if (PHONE_RE.test(raw)) return { phone: raw }
  throw new ApiError(400, 'Enter a valid email address or 10-digit mobile number')
}
