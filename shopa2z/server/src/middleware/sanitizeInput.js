import { ApiError } from '../utils/ApiError.js'

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

function inspectValue(value, depth = 0) {
  if (depth > 10 || value === null || typeof value !== 'object') return
  if (Array.isArray(value)) {
    for (const item of value) inspectValue(item, depth + 1)
    return
  }
  for (const key of Object.keys(value)) {
    if (DANGEROUS_KEYS.has(key) || key.startsWith('$') || key.includes('.')) {
      throw new ApiError(400, 'Request contains disallowed input key')
    }
    inspectValue(value[key], depth + 1)
  }
}

/**
 * Blocks MongoDB operator injection ($gt, $ne, $where, etc.), dotted-key injection,
 * and prototype-pollution keys (__proto__, constructor, prototype) across body, query, and params.
 */
export function sanitizeInput(req, _res, next) {
  try {
    if (req.body && typeof req.body === 'object') inspectValue(req.body)
    if (req.query && typeof req.query === 'object') inspectValue(req.query)
    if (req.params && typeof req.params === 'object') inspectValue(req.params)
    next()
  } catch (err) {
    next(err)
  }
}
