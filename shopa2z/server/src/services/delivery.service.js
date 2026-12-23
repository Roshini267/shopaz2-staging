import crypto from 'node:crypto'
import { env } from '../config/environment.js'
import { ORDER_STATUS } from '../constants/commerce.js'
import {
  DELIVERY_STATUS,
  DELIVERY_TRANSITIONS,
  OTP_MAX_ATTEMPTS,
  OTP_TTL_MINUTES,
  PARTNER_AVAILABILITY,
  PARTNER_VERIFICATION,
} from '../constants/operations.js'
import { ADMIN_ROLES, ROLES } from '../constants/roles.js'
import { Delivery } from '../models/Delivery.js'
import { DeliveryPartner } from '../models/DeliveryPartner.js'
import { Order } from '../models/Order.js'
import { Product } from '../models/Product.js'
import { User } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId, paginatedMeta, parsePagination } from '../utils/slug.js'
import { sha256 } from '../utils/tokens.js'
import { fulfillReservedStock } from './inventory.service.js'
import { createNotification } from './notification.service.js'

const isAdmin = (user) => Boolean(user && ADMIN_ROLES.includes(user.role))

function generateOtp() {
  return String(crypto.randomInt(100000, 1000000))
}

function timingSafeHexEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b))
}

// ---------- Delivery Partner Onboarding & Management ----------

export async function registerPartnerProfile(user, body = {}) {
  const existing = await DeliveryPartner.findOne({ user: user._id })
  if (existing) {
    throw new ApiError(409, 'A delivery partner profile already exists for this account')
  }
  const profile = await DeliveryPartner.create({
    user: user._id,
    fullName: String(body.fullName || user.fullName).trim(),
    phone: String(body.phone || user.phone || '').trim(),
    address: String(body.address || '').trim(),
    serviceAreas: Array.isArray(body.serviceAreas) ? body.serviceAreas.map(String) : [],
    vehicleType: body.vehicleType || 'MOTORCYCLE',
    vehicleNumber: String(body.vehicleNumber || '').trim().toUpperCase(),
    verificationStatus: PARTNER_VERIFICATION.PENDING,
    availabilityStatus: PARTNER_AVAILABILITY.OFFLINE,
  })
  return profile.toJSON()
}

export async function listPartners(query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const filter = {}
  if (query.verificationStatus) filter.verificationStatus = query.verificationStatus
  if (query.availabilityStatus) filter.availabilityStatus = query.availabilityStatus
  if (query.isActive !== undefined) filter.isActive = query.isActive === 'true'

  const [items, total] = await Promise.all([
    DeliveryPartner.find(filter).populate('user', 'fullName email phone role accountStatus').sort({ createdAt: -1 }).skip(skip).limit(limit),
    DeliveryPartner.countDocuments(filter),
  ])
  return { items: items.map((p) => p.toJSON()), pagination: paginatedMeta(total, page, limit) }
}

export async function getMyPartnerProfile(user) {
  const profile = await DeliveryPartner.findOne({ user: user._id }).populate('user', 'fullName email phone role accountStatus')
  if (!profile) throw new ApiError(404, 'Delivery partner profile not found')
  return profile.toJSON()
}

export async function reviewPartner(partnerId, { status, reason = '' }, adminUser) {
  const pid = ensureObjectId(partnerId, 'partnerId')
  if (![PARTNER_VERIFICATION.APPROVED, PARTNER_VERIFICATION.REJECTED].includes(status)) {
    throw new ApiError(400, 'Status must be APPROVED or REJECTED')
  }
  const partner = await DeliveryPartner.findById(pid)
  if (!partner) throw new ApiError(404, 'Delivery partner not found')

  partner.verificationStatus = status
  partner.rejectionReason = status === PARTNER_VERIFICATION.REJECTED ? String(reason).trim() : ''
  partner.reviewedBy = adminUser._id
  partner.reviewedAt = new Date()
  if (status === PARTNER_VERIFICATION.APPROVED) {
    partner.availabilityStatus = PARTNER_AVAILABILITY.AVAILABLE
    await User.findByIdAndUpdate(partner.user, { $set: { role: ROLES.DELIVERY_PARTNER } })
  }
  await partner.save()

  await createNotification({
    userId: partner.user,
    type: 'PARTNER_VERIFICATION',
    title: `Delivery partner application ${status.toLowerCase()}`,
    message: status === PARTNER_VERIFICATION.APPROVED
      ? 'You are now approved to accept deliveries.'
      : (partner.rejectionReason || 'Your application was rejected.'),
    link: '/delivery/dashboard',
  })

  return partner.toJSON()
}

export async function updateAvailability(user, availabilityStatus) {
  if (!Object.values(PARTNER_AVAILABILITY).includes(availabilityStatus)) {
    throw new ApiError(400, 'Invalid availability status')
  }
  const partner = await DeliveryPartner.findOneAndUpdate(
    { user: user._id },
    { $set: { availabilityStatus } },
    { returnDocument: 'after' },
  )
  if (!partner) throw new ApiError(404, 'Delivery partner profile not found')
  return partner.toJSON()
}

// ---------- Delivery Assignment & Tracking ----------

export async function assignDelivery({ orderId, partnerUserId, estimatedDelivery, adminUser }) {
  const oid = ensureObjectId(orderId, 'orderId')
  const pid = ensureObjectId(partnerUserId, 'partnerUserId')

  const [order, partnerProfile] = await Promise.all([
    Order.findById(oid).populate('seller', 'fullName phone city state'),
    DeliveryPartner.findOne({ user: pid }),
  ])
  if (!order) throw new ApiError(404, 'Order not found')
  if ([ORDER_STATUS.CANCELLED, ORDER_STATUS.DELIVERED].includes(order.orderStatus)) {
    throw new ApiError(409, `Cannot assign delivery for an order that is ${order.orderStatus}`)
  }
  if (!partnerProfile || !partnerProfile.isActive || partnerProfile.verificationStatus !== PARTNER_VERIFICATION.APPROVED) {
    throw new ApiError(400, 'Selected delivery partner must be approved and active')
  }

  let delivery = await Delivery.findOne({ order: order._id })
  const pickupAddress = {
    name: order.seller?.fullName || 'Seller',
    phone: order.seller?.phone || '',
    city: order.seller?.city || '',
    state: order.seller?.state || '',
  }

  if (!delivery) {
    delivery = await Delivery.create({
      order: order._id,
      deliveryPartner: pid,
      customer: order.customer,
      seller: order.seller._id || order.seller,
      pickupAddress,
      deliveryAddress: order.deliveryAddress,
      deliveryStatus: DELIVERY_STATUS.ASSIGNED,
      assignedAt: new Date(),
      estimatedDelivery: estimatedDelivery ? new Date(estimatedDelivery) : new Date(Date.now() + 3 * 86400000),
      history: [{ status: DELIVERY_STATUS.ASSIGNED, by: adminUser._id, note: 'Assigned by admin' }],
    })
  } else {
    if (!DELIVERY_TRANSITIONS[delivery.deliveryStatus]?.includes(DELIVERY_STATUS.ASSIGNED) && delivery.deliveryStatus !== DELIVERY_STATUS.ASSIGNED) {
      throw new ApiError(400, `Cannot reassign delivery currently in status ${delivery.deliveryStatus}`)
    }
    delivery.deliveryPartner = pid
    delivery.deliveryStatus = DELIVERY_STATUS.ASSIGNED
    delivery.assignedAt = new Date()
    delivery.history.push({ status: DELIVERY_STATUS.ASSIGNED, by: adminUser._id, note: 'Assigned by admin' })
    await delivery.save()
  }

  order.deliveryPartner = pid
  await order.save()

  await createNotification({
    userId: pid,
    type: 'DELIVERY_ASSIGNED',
    title: `New delivery assigned (${order.orderNumber})`,
    message: `Deliver to ${order.deliveryAddress.city}. Accept to proceed.`,
    link: '/delivery/dashboard',
    metadata: { orderId: order._id.toString(), deliveryId: delivery._id.toString() },
  })

  return delivery.toJSON()
}

export async function listDeliveries(actor, query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const filter = {}
  if (isAdmin(actor)) {
    if (query.partner) filter.deliveryPartner = ensureObjectId(query.partner, 'partner')
  } else if (actor.role === ROLES.DELIVERY_PARTNER) {
    filter.deliveryPartner = actor._id
  } else {
    filter.customer = actor._id
  }
  if (query.status) filter.deliveryStatus = query.status

  const [items, total] = await Promise.all([
    Delivery.find(filter)
      .populate('order', 'orderNumber orderStatus totalAmount items')
      .populate('deliveryPartner', 'fullName phone')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit),
    Delivery.countDocuments(filter),
  ])

  return { items: items.map((d) => d.toJSON()), pagination: paginatedMeta(total, page, limit) }
}

function assertAssignedPartnerOrAdmin(delivery, actor) {
  if (isAdmin(actor)) return
  if (!delivery.deliveryPartner || delivery.deliveryPartner.toString() !== actor._id.toString()) {
    throw new ApiError(403, 'Only the assigned delivery partner can update this delivery')
  }
}

export async function transitionDeliveryStatus({ deliveryId, nextStatus, actor, note = '' }) {
  const did = ensureObjectId(deliveryId, 'deliveryId')
  const delivery = await Delivery.findById(did)
  if (!delivery) throw new ApiError(404, 'Delivery not found')
  assertAssignedPartnerOrAdmin(delivery, actor)

  if (nextStatus === DELIVERY_STATUS.DELIVERED) {
    throw new ApiError(400, 'Use OTP verification (/verify-otp) to mark delivery as DELIVERED')
  }

  const allowed = DELIVERY_TRANSITIONS[delivery.deliveryStatus] || []
  if (!allowed.includes(nextStatus)) {
    throw new ApiError(400, `Cannot transition delivery from ${delivery.deliveryStatus} to ${nextStatus}`)
  }

  delivery.deliveryStatus = nextStatus
  if (nextStatus === DELIVERY_STATUS.ACCEPTED) delivery.acceptedAt = new Date()
  if (nextStatus === DELIVERY_STATUS.PICKED_UP) delivery.pickedUpAt = new Date()
  if (nextStatus === DELIVERY_STATUS.FAILED) delivery.deliveryAttempts += 1
  delivery.history.push({ status: nextStatus, by: actor._id, note: String(note || '') })
  await delivery.save()

  // Keep parent Order status synced for key milestones
  const order = await Order.findById(delivery.order)
  if (order) {
    if (nextStatus === DELIVERY_STATUS.OUT_FOR_DELIVERY && order.orderStatus === ORDER_STATUS.SHIPPED) {
      order.orderStatus = ORDER_STATUS.OUT_FOR_DELIVERY
      order.statusHistory.push({ status: ORDER_STATUS.OUT_FOR_DELIVERY, by: actor._id, note: 'Out for delivery' })
      await order.save()
    }

    const notifMap = {
      [DELIVERY_STATUS.ACCEPTED]: [order.customer, 'DELIVERY_ACCEPTED', 'Delivery partner accepted your order'],
      [DELIVERY_STATUS.PICKED_UP]: [order.customer, 'DELIVERY_PICKED_UP', 'Your order has been picked up'],
      [DELIVERY_STATUS.OUT_FOR_DELIVERY]: [order.customer, 'OUT_FOR_DELIVERY', 'Your order is out for delivery'],
      [DELIVERY_STATUS.FAILED]: [order.customer, 'DELIVERY_FAILED', 'Delivery attempt failed'],
    }
    const n = notifMap[nextStatus]
    if (n) {
      await createNotification({
        userId: n[0],
        type: n[1],
        title: n[2],
        message: `Order ${order.orderNumber}${note ? `: ${note}` : ''}`,
        link: `/orders/${order._id}/track`,
      })
    }
  }

  return delivery.toJSON()
}

// ---------- Delivery OTP Verification ----------

export async function generateDeliveryOtp({ deliveryId, actor }) {
  const did = ensureObjectId(deliveryId, 'deliveryId')
  const delivery = await Delivery.findById(did).select('+otpHash +otpExpiresAt +otpAttempts')
  if (!delivery) throw new ApiError(404, 'Delivery not found')
  assertAssignedPartnerOrAdmin(delivery, actor)

  if (![DELIVERY_STATUS.OUT_FOR_DELIVERY, DELIVERY_STATUS.IN_TRANSIT, DELIVERY_STATUS.PICKED_UP].includes(delivery.deliveryStatus)) {
    throw new ApiError(400, 'OTP can only be generated once the package is picked up or out for delivery')
  }

  const rawOtp = generateOtp()
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000)

  delivery.otpHash = sha256(`${delivery._id}:${rawOtp}`)
  delivery.otpExpiresAt = expiresAt
  delivery.otpAttempts = 0
  await delivery.save()

  const order = await Order.findById(delivery.order)
  await createNotification({
    userId: delivery.customer,
    type: 'DELIVERY_OTP',
    title: 'Delivery verification code ready',
    message: `Share your delivery OTP with the delivery partner for order ${order?.orderNumber || ''}. Valid for ${OTP_TTL_MINUTES} minutes.`,
    link: order ? `/orders/${order._id}/track` : '/orders',
  })

  if (!env.isProduction) {
    return {
      generated: true,
      expiresAt,
      delivery: 'development-only',
      devOtp: rawOtp, // strictly suppressed in production
    }
  }

  return { generated: true, expiresAt }
}

export async function verifyDeliveryOtp({ deliveryId, otp, actor }) {
  const did = ensureObjectId(deliveryId, 'deliveryId')
  const delivery = await Delivery.findById(did).select('+otpHash +otpExpiresAt +otpAttempts')
  if (!delivery) throw new ApiError(404, 'Delivery not found')
  assertAssignedPartnerOrAdmin(delivery, actor)

  if (delivery.deliveryStatus === DELIVERY_STATUS.DELIVERED) {
    throw new ApiError(409, 'This delivery is already marked as delivered')
  }
  if (!delivery.otpHash || !delivery.otpExpiresAt) {
    throw new ApiError(400, 'No active delivery OTP. Generate an OTP first.')
  }
  if (delivery.otpAttempts >= OTP_MAX_ATTEMPTS) {
    throw new ApiError(429, 'Maximum OTP verification attempts exceeded. Regenerate OTP.')
  }
  if (delivery.otpExpiresAt.getTime() <= Date.now()) {
    throw new ApiError(400, 'Delivery OTP has expired. Regenerate OTP.')
  }

  const submittedHash = sha256(`${delivery._id}:${String(otp ?? '').trim()}`)
  if (!timingSafeHexEqual(delivery.otpHash, submittedHash)) {
    delivery.otpAttempts += 1
    await delivery.save()
    const remaining = Math.max(0, OTP_MAX_ATTEMPTS - delivery.otpAttempts)
    throw new ApiError(400, `Invalid OTP. ${remaining} attempt(s) remaining.`)
  }

  // Invalidate OTP immediately and complete delivery
  delivery.otpHash = null
  delivery.otpExpiresAt = null
  delivery.otpAttempts = 0
  delivery.otpVerifiedAt = new Date()
  delivery.deliveredAt = new Date()
  delivery.deliveryStatus = DELIVERY_STATUS.DELIVERED
  delivery.history.push({ status: DELIVERY_STATUS.DELIVERED, by: actor._id, note: 'OTP verified and delivered' })
  await delivery.save()

  const order = await Order.findById(delivery.order)
  if (order && order.orderStatus !== ORDER_STATUS.DELIVERED) {
    for (const item of order.items) {
      await fulfillReservedStock({
        variantId: item.variant,
        quantity: item.quantity,
        orderNumber: order.orderNumber,
        actorId: actor._id,
      })
      await Product.findByIdAndUpdate(item.product, { $inc: { popularity: item.quantity } })
    }
    order.orderStatus = ORDER_STATUS.DELIVERED
    order.statusHistory.push({ status: ORDER_STATUS.DELIVERED, by: actor._id, note: 'Delivered with OTP verification' })
    await order.save()

    await createNotification({
      userId: order.customer,
      type: 'ORDER_DELIVERED',
      title: `Order ${order.orderNumber} delivered`,
      message: 'Your order has been verified and delivered.',
      link: `/orders/${order._id}/track`,
    })
  }

  return delivery.toJSON()
}
