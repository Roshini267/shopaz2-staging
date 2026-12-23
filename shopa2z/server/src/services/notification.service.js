import { env } from '../config/environment.js'
import { Notification } from '../models/Notification.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId, paginatedMeta, parsePagination } from '../utils/slug.js'

/**
 * External SMS / WhatsApp / Email notification adapter stub.
 * Disabled by default — never sends real messages unless a provider is explicitly approved and configured.
 */
export async function dispatchExternalAlert(channel, _recipient, _message) {
  const ch = String(channel || '').toLowerCase()
  const provider = ch === 'email'
    ? env.comms.emailProvider
    : ch === 'sms'
      ? env.comms.smsProvider
      : ch === 'whatsapp'
        ? env.comms.whatsappProvider
        : 'none'
  return {
    sent: false,
    configured: false,
    channel: ch,
    provider,
    reason: 'No external notification provider is activated in this environment',
  }
}

export async function createNotification({ userId, type, title, message, link = '', metadata = {} }) {
  if (!userId) return null
  return Notification.create({
    user: userId,
    type,
    title: String(title).slice(0, 160),
    message: String(message).slice(0, 500),
    link,
    metadata,
  })
}

export async function listNotifications(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const filter = { user: userId }
  if (query.unreadOnly === 'true') filter.isRead = false

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: userId, isRead: false }),
  ])

  return {
    items: items.map((n) => n.toJSON()),
    unreadCount,
    pagination: paginatedMeta(total, page, limit),
  }
}

export async function markNotificationRead(userId, notificationId) {
  const nid = ensureObjectId(notificationId, 'notificationId')
  const updated = await Notification.findOneAndUpdate(
    { _id: nid, user: userId },
    { $set: { isRead: true, readAt: new Date() } },
    { returnDocument: 'after' },
  )
  if (!updated) throw new ApiError(404, 'Notification not found')
  return updated.toJSON()
}

export async function markAllNotificationsRead(userId) {
  const result = await Notification.updateMany(
    { user: userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } },
  )
  return { updated: result.modifiedCount || 0 }
}
