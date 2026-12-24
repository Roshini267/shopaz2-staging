import crypto from 'node:crypto'
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES, Complaint } from '../models/Complaint.js'
import { Order } from '../models/Order.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId, paginatedMeta, parsePagination } from '../utils/slug.js'

export async function createComplaint(body, user) {
  const subject = String(body?.subject || '').trim()
  const message = String(body?.message || '').trim()
  if (subject.length < 3) throw new ApiError(400, 'Subject must be at least 3 characters')
  if (message.length < 10) throw new ApiError(400, 'Message must be at least 10 characters')

  const category = COMPLAINT_CATEGORIES.includes(body?.category) ? body.category : 'OTHER'
  let orderId = null
  if (body?.orderId) {
    const oid = ensureObjectId(body.orderId, 'orderId')
    const order = await Order.findOne({ _id: oid, customer: user._id }).select('_id')
    if (!order) throw new ApiError(404, 'Order not found for this account')
    orderId = order._id
  }

  const ticketNumber = `CMP-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
  const complaint = await Complaint.create({
    ticketNumber,
    user: user._id,
    order: orderId,
    category,
    subject: subject.slice(0, 160),
    message: message.slice(0, 2000),
    status: 'OPEN',
  })
  return complaint.toJSON()
}

export async function listMyComplaints(user, query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const filter = { user: user._id }
  const [items, total] = await Promise.all([
    Complaint.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Complaint.countDocuments(filter),
  ])
  return { items: items.map((c) => c.toJSON()), pagination: paginatedMeta(total, page, limit) }
}

export async function listAllComplaints(query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const filter = {}
  if (query.status && COMPLAINT_STATUSES.includes(query.status)) filter.status = query.status
  const [items, total] = await Promise.all([
    Complaint.find(filter).populate('user', 'fullName email phone').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Complaint.countDocuments(filter),
  ])
  return { items: items.map((c) => c.toJSON()), pagination: paginatedMeta(total, page, limit) }
}

export async function updateComplaint(id, body, admin) {
  const cid = ensureObjectId(id, 'complaintId')
  const complaint = await Complaint.findById(cid)
  if (!complaint) throw new ApiError(404, 'Complaint not found')
  if (body.status !== undefined) {
    if (!COMPLAINT_STATUSES.includes(body.status)) throw new ApiError(400, 'Invalid complaint status')
    complaint.status = body.status
    if (body.status === 'RESOLVED' || body.status === 'CLOSED') {
      complaint.resolvedBy = admin._id
      complaint.resolvedAt = new Date()
    }
  }
  if (body.adminRemarks !== undefined) {
    complaint.adminRemarks = String(body.adminRemarks).trim().slice(0, 1000)
  }
  await complaint.save()
  return complaint.toJSON()
}
