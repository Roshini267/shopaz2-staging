import crypto from 'node:crypto'
import { INVENTORY_TX, ORDER_STATUS, PAYMENT_STATUS } from '../constants/commerce.js'
import {
  REFUND_STATUS,
  REFUND_TRANSITIONS,
  RETURN_CONDITIONS,
  RETURN_REASONS,
  RETURN_STATUS,
  RETURN_WINDOW_DAYS,
} from '../constants/operations.js'
import { ADMIN_ROLES, ROLES } from '../constants/roles.js'
import { Order } from '../models/Order.js'
import { Refund } from '../models/Refund.js'
import { ReturnRequest } from '../models/ReturnRequest.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId, paginatedMeta, parsePagination } from '../utils/slug.js'
import { addStock } from './inventory.service.js'
import { createNotification } from './notification.service.js'

const isAdmin = (user) => Boolean(user && ADMIN_ROLES.includes(user.role))

export async function createReturnRequest({ user, body = {} }) {
  const orderId = ensureObjectId(body.orderId, 'orderId')
  const variantId = ensureObjectId(body.variantId, 'variantId')

  if (!RETURN_REASONS.includes(body.returnReason)) {
    throw new ApiError(400, 'Please select a valid return reason')
  }

  const order = await Order.findById(orderId)
  if (!order) throw new ApiError(404, 'Order not found')
  if (order.customer.toString() !== user._id.toString()) {
    throw new ApiError(403, 'You can only request returns for your own orders')
  }
  if (order.orderStatus !== ORDER_STATUS.DELIVERED && order.orderStatus !== ORDER_STATUS.RETURN_REQUESTED) {
    throw new ApiError(400, 'Returns can only be requested for delivered orders')
  }

  // Enforce configurable return window from delivery timestamp (fallback updatedAt)
  const deliveredEntry = [...order.statusHistory].reverse().find((h) => h.status === ORDER_STATUS.DELIVERED)
  const deliveredAt = deliveredEntry ? new Date(deliveredEntry.at) : order.updatedAt
  const windowMs = RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000
  if (Date.now() - deliveredAt.getTime() > windowMs) {
    throw new ApiError(400, `Return window of ${RETURN_WINDOW_DAYS} days has expired`)
  }

  const item = order.items.find((i) => i.variant.toString() === variantId.toString())
  if (!item) throw new ApiError(404, 'Order item not found in this order')

  const existing = await ReturnRequest.exists({ order: order._id, 'orderItem.variant': variantId })
  if (existing) {
    throw new ApiError(409, 'A return request already exists for this order item')
  }

  const reqDoc = await ReturnRequest.create({
    order: order._id,
    orderItem: {
      product: item.product,
      variant: item.variant,
      sku: item.sku,
      name: item.name,
      image: item.image,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
    },
    customer: user._id,
    seller: order.seller,
    returnReason: body.returnReason,
    description: String(body.description || '').trim(),
    evidenceImages: Array.isArray(body.evidenceImages) ? body.evidenceImages.map(String) : [],
    returnStatus: RETURN_STATUS.REQUESTED,
    refundStatus: REFUND_STATUS.PENDING,
    refundAmount: item.unitPrice * item.quantity,
    history: [{ status: RETURN_STATUS.REQUESTED, by: user._id, note: body.returnReason }],
  })

  if (order.orderStatus === ORDER_STATUS.DELIVERED) {
    order.orderStatus = ORDER_STATUS.RETURN_REQUESTED
    order.statusHistory.push({ status: ORDER_STATUS.RETURN_REQUESTED, by: user._id, note: `Return requested for ${item.name}` })
    await order.save()
  }

  await Promise.all([
    createNotification({
      userId: order.seller,
      type: 'RETURN_REQUESTED',
      title: `Return requested: ${item.name}`,
      message: `Order ${order.orderNumber} (${body.returnReason})`,
      link: '/seller/orders',
    }),
    createNotification({
      userId: user._id,
      type: 'RETURN_REQUESTED',
      title: 'Return request submitted',
      message: `We received your return request for ${item.name}.`,
      link: '/returns',
    }),
  ])

  return reqDoc.toJSON()
}

export async function listReturns(actor, query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const filter = {}
  if (isAdmin(actor)) {
    if (query.seller) filter.seller = ensureObjectId(query.seller, 'seller')
  } else if (actor.role === ROLES.SELLER || actor.role === ROLES.FARMER) {
    filter.seller = actor._id
  } else if (actor.role === ROLES.DELIVERY_PARTNER) {
    filter.pickupPartner = actor._id
  } else {
    filter.customer = actor._id
  }
  if (query.status) filter.returnStatus = query.status

  const [items, total] = await Promise.all([
    ReturnRequest.find(filter)
      .populate('order', 'orderNumber orderStatus')
      .populate('customer', 'fullName email phone')
      .populate('seller', 'fullName business')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ReturnRequest.countDocuments(filter),
  ])

  return { items: items.map((r) => r.toJSON()), pagination: paginatedMeta(total, page, limit) }
}

export async function getReturnById(id, actor) {
  const rid = ensureObjectId(id, 'returnId')
  const doc = await ReturnRequest.findById(rid)
    .populate('order', 'orderNumber deliveryAddress')
    .populate('customer', 'fullName email phone')
    .populate('seller', 'fullName business')
  if (!doc) throw new ApiError(404, 'Return request not found')

  const uid = actor._id.toString()
  const allowed =
    isAdmin(actor) ||
    doc.customer._id.toString() === uid ||
    doc.seller._id.toString() === uid ||
    (doc.pickupPartner && doc.pickupPartner.toString() === uid)
  if (!allowed) throw new ApiError(403, 'You do not have permission to view this return request')

  return doc.toJSON()
}

function assertSellerOrAdmin(doc, actor) {
  if (isAdmin(actor)) return
  if (doc.seller.toString() !== actor._id.toString()) {
    throw new ApiError(403, 'Only the product seller or an admin can review this return')
  }
}

export async function approveReturn({ returnId, actor, remarks = '', pickupPartnerId = null }) {
  const rid = ensureObjectId(returnId, 'returnId')
  const doc = await ReturnRequest.findById(rid)
  if (!doc) throw new ApiError(404, 'Return request not found')
  assertSellerOrAdmin(doc, actor)

  if (![RETURN_STATUS.REQUESTED, RETURN_STATUS.UNDER_REVIEW].includes(doc.returnStatus)) {
    throw new ApiError(400, `Cannot approve return in status ${doc.returnStatus}`)
  }

  const now = new Date()
  doc.reviewedAt = now
  doc.approvedAt = now
  doc.returnStatus = pickupPartnerId ? RETURN_STATUS.PICKUP_SCHEDULED : RETURN_STATUS.APPROVED
  if (pickupPartnerId) doc.pickupPartner = ensureObjectId(pickupPartnerId, 'pickupPartnerId')
  if (isAdmin(actor)) doc.adminRemarks = String(remarks).trim()
  else doc.sellerRemarks = String(remarks).trim()
  doc.history.push({ status: doc.returnStatus, by: actor._id, note: String(remarks || 'Approved') })
  await doc.save()

  await createNotification({
    userId: doc.customer,
    type: 'RETURN_APPROVED',
    title: 'Return request approved',
    message: `${doc.orderItem.name}${pickupPartnerId ? ' — pickup has been scheduled.' : ''}`,
    link: '/returns',
  })

  return doc.toJSON()
}

export async function rejectReturn({ returnId, actor, remarks }) {
  const rid = ensureObjectId(returnId, 'returnId')
  const doc = await ReturnRequest.findById(rid)
  if (!doc) throw new ApiError(404, 'Return request not found')
  assertSellerOrAdmin(doc, actor)

  if (![RETURN_STATUS.REQUESTED, RETURN_STATUS.UNDER_REVIEW].includes(doc.returnStatus)) {
    throw new ApiError(400, `Cannot reject return in status ${doc.returnStatus}`)
  }

  doc.reviewedAt = new Date()
  doc.returnStatus = RETURN_STATUS.REJECTED
  doc.refundStatus = REFUND_STATUS.NOT_ELIGIBLE
  if (isAdmin(actor)) doc.adminRemarks = String(remarks || '').trim()
  else doc.sellerRemarks = String(remarks || '').trim()
  doc.history.push({ status: RETURN_STATUS.REJECTED, by: actor._id, note: String(remarks || 'Rejected') })
  await doc.save()

  await createNotification({
    userId: doc.customer,
    type: 'RETURN_REJECTED',
    title: 'Return request rejected',
    message: String(remarks || doc.orderItem.name),
    link: '/returns',
  })

  return doc.toJSON()
}

export async function markReturnPickedUp({ returnId, actor, note = '' }) {
  const rid = ensureObjectId(returnId, 'returnId')
  const doc = await ReturnRequest.findById(rid)
  if (!doc) throw new ApiError(404, 'Return request not found')

  const allowed =
    isAdmin(actor) ||
    (doc.pickupPartner && doc.pickupPartner.toString() === actor._id.toString())
  if (!allowed) {
    throw new ApiError(403, 'Only the assigned pickup partner or admin can confirm return pickup')
  }

  if (![RETURN_STATUS.APPROVED, RETURN_STATUS.PICKUP_SCHEDULED].includes(doc.returnStatus)) {
    throw new ApiError(400, `Cannot pick up return in status ${doc.returnStatus}`)
  }

  doc.pickedUpAt = new Date()
  doc.returnStatus = RETURN_STATUS.PICKED_UP
  doc.history.push({ status: RETURN_STATUS.PICKED_UP, by: actor._id, note: note || 'Picked up from customer' })
  await doc.save()

  await createNotification({
    userId: doc.customer,
    type: 'RETURN_PICKED_UP',
    title: 'Return item picked up',
    message: `${doc.orderItem.name} is on its way back to the seller.`,
    link: '/returns',
  })

  return doc.toJSON()
}

/**
 * Seller receives and inspects returned item.
 * - Restocks inventory ONLY when condition === 'RESTOCKABLE' (with RETURN_RESTOCK InventoryLog).
 * - DAMAGED / DEFECTIVE / MISSING_PARTS items are NEVER auto-restocked!
 * - Creates a Refund record when eligible.
 */
export async function inspectReturn({ returnId, actor, condition, remarks = '', approveRefund = true }) {
  const rid = ensureObjectId(returnId, 'returnId')
  const doc = await ReturnRequest.findById(rid)
  if (!doc) throw new ApiError(404, 'Return request not found')
  assertSellerOrAdmin(doc, actor)

  if (![RETURN_STATUS.PICKED_UP, RETURN_STATUS.RECEIVED_BY_SELLER, RETURN_STATUS.INSPECTION].includes(doc.returnStatus)) {
    throw new ApiError(400, `Cannot inspect return in status ${doc.returnStatus}`)
  }
  if (!RETURN_CONDITIONS.includes(condition)) {
    throw new ApiError(400, `Condition must be one of: ${RETURN_CONDITIONS.join(', ')}`)
  }

  doc.receivedAt = doc.receivedAt || new Date()
  doc.condition = condition
  doc.sellerRemarks = String(remarks || '').trim()

  // Conditional restock — only RESTOCKABLE items return to sellable stock
  if (condition === 'RESTOCKABLE' && !doc.restocked) {
    await addStock({
      variantId: doc.orderItem.variant,
      quantity: doc.orderItem.quantity,
      transactionType: INVENTORY_TX.RETURN_RESTOCK,
      reason: `Return ${doc._id} passed inspection as RESTOCKABLE`,
      referenceType: 'RETURN',
      referenceId: doc._id.toString(),
      actor,
    })
    doc.restocked = true
  }

  let refund = null
  if (approveRefund) {
    doc.returnStatus = RETURN_STATUS.REFUND_PENDING
    doc.refundStatus = REFUND_STATUS.PENDING
    doc.history.push({ status: RETURN_STATUS.REFUND_PENDING, by: actor._id, note: `Inspected: ${condition}` })

    refund = await Refund.findOneAndUpdate(
      { returnRequest: doc._id },
      {
        $setOnInsert: {
          returnRequest: doc._id,
          order: doc.order,
          customer: doc.customer,
          amount: doc.refundAmount,
          status: REFUND_STATUS.PENDING,
          method: 'DEMO_REFUND',
          referenceId: `DREF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
          isDemoRefund: true,
        },
      },
      { upsert: true, returnDocument: 'after' },
    )
  } else {
    doc.returnStatus = RETURN_STATUS.COMPLETED
    doc.completedAt = new Date()
    doc.refundStatus = REFUND_STATUS.NOT_ELIGIBLE
    doc.history.push({ status: RETURN_STATUS.COMPLETED, by: actor._id, note: `Inspected: ${condition} (not eligible for refund)` })
  }

  await doc.save()

  await createNotification({
    userId: doc.customer,
    type: 'REFUND_STATUS',
    title: approveRefund ? 'Return inspected — refund pending (demo)' : 'Return inspection complete',
    message: `${doc.orderItem.name}: ${condition}`,
    link: '/returns',
  })

  return { returnRequest: doc.toJSON(), refund: refund ? refund.toJSON() : null }
}

// ---------- Demo Refund Workflow ----------

export async function listRefunds(actor, query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const filter = isAdmin(actor) ? {} : { customer: actor._id }
  if (query.status) filter.status = query.status

  const [items, total] = await Promise.all([
    Refund.find(filter)
      .populate('order', 'orderNumber')
      .populate('returnRequest', 'returnStatus orderItem')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Refund.countDocuments(filter),
  ])
  return { items: items.map((r) => r.toJSON()), pagination: paginatedMeta(total, page, limit) }
}

export async function updateRefundStatus({ refundId, status, notes = '', adminUser }) {
  const rid = ensureObjectId(refundId, 'refundId')
  const refund = await Refund.findById(rid)
  if (!refund) throw new ApiError(404, 'Refund not found')

  const allowed = REFUND_TRANSITIONS[refund.status] || []
  if (!allowed.includes(status)) {
    throw new ApiError(400, `Cannot transition refund from ${refund.status} to ${status}`)
  }

  refund.status = status
  refund.notes = String(notes || refund.notes).trim()
  refund.processedBy = adminUser._id
  refund.processedAt = new Date()
  await refund.save()

  const ret = await ReturnRequest.findById(refund.returnRequest)
  if (ret) {
    ret.refundStatus = status
    if (status === REFUND_STATUS.COMPLETED) {
      ret.returnStatus = RETURN_STATUS.REFUNDED
      ret.completedAt = new Date()
      ret.history.push({ status: RETURN_STATUS.REFUNDED, by: adminUser._id, note: 'Demo refund completed' })
      await Order.findByIdAndUpdate(ret.order, {
        $set: { orderStatus: ORDER_STATUS.RETURNED, paymentStatus: PAYMENT_STATUS.REFUNDED },
      })
    }
    await ret.save()
  }

  await createNotification({
    userId: refund.customer,
    type: 'REFUND_STATUS',
    title: `Refund ${status.toLowerCase()} (demo)`,
    message: `Refund ${refund.referenceId} for ₹${refund.amount}`,
    link: '/returns',
  })

  return refund.toJSON()
}
