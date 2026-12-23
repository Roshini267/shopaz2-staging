import { AuditLog } from '../models/AuditLog.js'
import { paginatedMeta, parsePagination } from '../utils/slug.js'

const SENSITIVE_KEY_RE = /password|secret|token|otp|hash|authorization|cookie/i

function scrubSecrets(value, depth = 0) {
  if (depth > 5 || value === null || value === undefined) return value
  if (typeof value !== 'object') return value
  if (value instanceof Date) return value
  if (Array.isArray(value)) return value.map((v) => scrubSecrets(v, depth + 1))

  const clean = {}
  for (const [k, v] of Object.entries(value)) {
    if (SENSITIVE_KEY_RE.test(k)) {
      clean[k] = '[REDACTED]'
    } else {
      clean[k] = scrubSecrets(v, depth + 1)
    }
  }
  return clean
}

export function reqMeta(req) {
  return {
    ip: req?.ip || '',
    userAgent: String(req?.get?.('user-agent') || '').slice(0, 200),
    method: req?.method || '',
    path: req?.originalUrl || '',
  }
}

export async function logAdminAction({
  performedBy,
  action,
  resourceType,
  resourceId = '',
  previousValues = null,
  newValues = null,
  req = null,
}) {
  if (!performedBy) return null
  return AuditLog.create({
    performedBy,
    action,
    resourceType,
    resourceId: String(resourceId || ''),
    previousValues: scrubSecrets(previousValues),
    newValues: scrubSecrets(newValues),
    requestMetadata: reqMeta(req),
  })
}

export async function listAuditLogs(query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const filter = {}
  if (query.action) filter.action = query.action
  if (query.resourceType) filter.resourceType = query.resourceType
  if (query.performedBy) filter.performedBy = query.performedBy
  if (query.from || query.to) {
    filter.createdAt = {}
    if (query.from) filter.createdAt.$gte = new Date(query.from)
    if (query.to) filter.createdAt.$lte = new Date(query.to)
  }

  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('performedBy', 'fullName email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AuditLog.countDocuments(filter),
  ])

  return { items: items.map((i) => i.toJSON()), pagination: paginatedMeta(total, page, limit) }
}
