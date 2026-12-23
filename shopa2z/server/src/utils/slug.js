import mongoose from 'mongoose'
import { ApiError } from './ApiError.js'

export function slugify(text) {
  return String(text ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function parsePagination(query = {}, defaults = { page: 1, limit: 20, maxLimit: 100 }) {
  const rawPage = Number.parseInt(query.page ?? defaults.page, 10)
  const rawLimit = Number.parseInt(query.limit ?? defaults.limit, 10)
  const page = Number.isNaN(rawPage) || rawPage < 1 ? 1 : rawPage
  const limit = Number.isNaN(rawLimit) || rawLimit < 1
    ? defaults.limit
    : Math.min(rawLimit, defaults.maxLimit)
  return { page, limit, skip: (page - 1) * limit }
}

export function ensureObjectId(id, label = 'ID') {
  if (!id || !mongoose.isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label}: ${id}`)
  }
  return new mongoose.Types.ObjectId(id)
}

export function escapeRegex(text) {
  return String(text ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function paginatedMeta(total, page, limit) {
  return {
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  }
}
