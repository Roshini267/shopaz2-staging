import crypto from 'node:crypto'
import { ORDER_STATUS } from '../constants/commerce.js'
import {
  COMMISSION_TYPES,
  DEFAULT_PLATFORM_SETTINGS,
  PAYOUT_STATUS,
  PAYOUT_TRANSITIONS,
} from '../constants/governance.js'
import { Banner } from '../models/Banner.js'
import { CommissionRule } from '../models/CommissionRule.js'
import { Order } from '../models/Order.js'
import { PlatformSettings } from '../models/PlatformSettings.js'
import { Product } from '../models/Product.js'
import { SellerPayout } from '../models/SellerPayout.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId, paginatedMeta, parsePagination } from '../utils/slug.js'
import { logAdminAction } from './audit.service.js'

// ---------- Banners ----------

function assertSafeUrl(value, fieldLabel, allowEmpty = false) {
  const s = String(value ?? '').trim()
  if (!s) {
    if (allowEmpty) return ''
    throw new ApiError(400, `${fieldLabel} is required`)
  }
  if (s.startsWith('/') && !s.startsWith('//')) return s
  try {
    const parsed = new URL(s)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return s
  } catch {
    // Fall through to error
  }
  throw new ApiError(400, `${fieldLabel} must be a relative path or an http/https URL`)
}

export async function listBanners(query = {}, activeOnly = false) {
  const filter = {}
  if (query.placement) filter.placement = query.placement
  if (activeOnly) {
    const now = new Date()
    filter.isActive = true
    filter.$and = [
      { $or: [{ startDate: null }, { startDate: { $lte: now } }] },
      { $or: [{ endDate: null }, { endDate: { $gte: now } }] },
    ]
  }
  const items = await Banner.find(filter).sort({ displayOrder: 1, createdAt: -1 })
  return items.map((b) => b.toJSON())
}

export async function createBanner(body, actor, req) {
  const banner = await Banner.create({
    title: String(body.title || '').trim(),
    description: String(body.description || '').trim(),
    image: assertSafeUrl(body.image, 'Banner image', true),
    targetUrl: assertSafeUrl(body.targetUrl || '/', 'Target URL', false),
    placement: body.placement || 'HERO',
    startDate: body.startDate ? new Date(body.startDate) : null,
    endDate: body.endDate ? new Date(body.endDate) : null,
    isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    displayOrder: Number.isFinite(Number(body.displayOrder)) ? Number(body.displayOrder) : 0,
    createdBy: actor._id,
  })
  await logAdminAction({
    performedBy: actor._id,
    action: 'BANNER_CREATED',
    resourceType: 'BANNER',
    resourceId: banner._id.toString(),
    newValues: banner.toJSON(),
    req,
  })
  return banner.toJSON()
}

export async function updateBanner(id, body, actor, req) {
  const bid = ensureObjectId(id, 'bannerId')
  const banner = await Banner.findById(bid)
  if (!banner) throw new ApiError(404, 'Banner not found')
  const prev = banner.toJSON()

  for (const k of ['title', 'description', 'placement', 'isActive']) {
    if (body[k] !== undefined) banner[k] = body[k]
  }
  if (body.image !== undefined) banner.image = assertSafeUrl(body.image, 'Banner image', true)
  if (body.targetUrl !== undefined) banner.targetUrl = assertSafeUrl(body.targetUrl, 'Target URL', false)
  if (body.startDate !== undefined) banner.startDate = body.startDate ? new Date(body.startDate) : null
  if (body.endDate !== undefined) banner.endDate = body.endDate ? new Date(body.endDate) : null
  if (body.displayOrder !== undefined) banner.displayOrder = Number(body.displayOrder)

  await banner.save()
  await logAdminAction({
    performedBy: actor._id,
    action: 'BANNER_UPDATED',
    resourceType: 'BANNER',
    resourceId: bid.toString(),
    previousValues: prev,
    newValues: banner.toJSON(),
    req,
  })
  return banner.toJSON()
}

export async function deleteBanner(id, actor, req) {
  const bid = ensureObjectId(id, 'bannerId')
  const banner = await Banner.findByIdAndDelete(bid)
  if (!banner) throw new ApiError(404, 'Banner not found')
  await logAdminAction({
    performedBy: actor._id,
    action: 'BANNER_DELETED',
    resourceType: 'BANNER',
    resourceId: bid.toString(),
    previousValues: banner.toJSON(),
    req,
  })
  return { deleted: true, id: bid.toString() }
}

// ---------- Platform Settings ----------

export async function getPlatformSettings() {
  let doc = await PlatformSettings.findOne({ key: 'default' })
  if (!doc) {
    doc = await PlatformSettings.create({ key: 'default', ...DEFAULT_PLATFORM_SETTINGS })
  }
  return doc.toJSON()
}

export async function updatePlatformSettings(body = {}, actor, req) {
  let doc = await PlatformSettings.findOne({ key: 'default' })
  if (!doc) {
    doc = new PlatformSettings({ key: 'default', ...DEFAULT_PLATFORM_SETTINGS })
  }
  const prev = doc.toJSON()
  const sections = ['general', 'commerce', 'tax', 'returns', 'inventory', 'seller', 'notifications']

  for (const s of sections) {
    if (body[s] && typeof body[s] === 'object') {
      doc[s] = { ...doc[s], ...body[s] }
      doc.markModified(s)
    }
  }
  if (doc.seller?.defaultCommissionPercent < 0 || doc.seller?.defaultCommissionPercent > 100) {
    throw new ApiError(400, 'defaultCommissionPercent must be between 0 and 100')
  }
  if (doc.returns?.returnWindowDays < 0 || doc.returns?.returnWindowDays > 90) {
    throw new ApiError(400, 'returnWindowDays must be between 0 and 90')
  }
  doc.updatedBy = actor._id
  await doc.save()

  await logAdminAction({
    performedBy: actor._id,
    action: 'PLATFORM_SETTINGS_UPDATED',
    resourceType: 'SETTINGS',
    resourceId: doc._id.toString(),
    previousValues: prev,
    newValues: doc.toJSON(),
    req,
  })
  return doc.toJSON()
}

// ---------- Commission Rules ----------

export async function listCommissionRules() {
  const items = await CommissionRule.find()
    .populate('seller', 'fullName business')
    .populate('category', 'name slug')
    .populate('product', 'name slug')
    .sort({ isActive: -1, createdAt: -1 })
  return items.map((r) => r.toJSON())
}

export async function createCommissionRule(body, actor, req) {
  const seller = body.seller ? ensureObjectId(body.seller, 'seller') : null
  const category = body.category ? ensureObjectId(body.category, 'category') : null
  const product = body.product ? ensureObjectId(body.product, 'product') : null
  const effectiveFrom = body.effectiveFrom ? new Date(body.effectiveFrom) : new Date()
  const effectiveUntil = body.effectiveUntil ? new Date(body.effectiveUntil) : null

  // Prevent unintended duplicate active overlapping rules for the exact same scope
  const overlap = await CommissionRule.findOne({
    seller,
    category,
    product,
    isActive: true,
    $and: [
      { $or: [{ effectiveUntil: null }, { effectiveUntil: { $gt: effectiveFrom } }] },
      effectiveUntil ? { effectiveFrom: { $lt: effectiveUntil } } : {},
    ],
  })
  if (overlap) {
    throw new ApiError(409, 'An active overlapping commission rule already exists for this scope')
  }

  const rule = await CommissionRule.create({
    seller,
    category,
    product,
    commissionType: body.commissionType || COMMISSION_TYPES.PERCENTAGE,
    commissionValue: Number(body.commissionValue),
    effectiveFrom,
    effectiveUntil,
    isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    notes: String(body.notes || '').trim(),
    createdBy: actor._id,
  })

  await logAdminAction({
    performedBy: actor._id,
    action: 'COMMISSION_RULE_CREATED',
    resourceType: 'COMMISSION',
    resourceId: rule._id.toString(),
    newValues: rule.toJSON(),
    req,
  })
  return rule.toJSON()
}

export async function updateCommissionRule(id, body, actor, req) {
  const cid = ensureObjectId(id, 'commissionId')
  const rule = await CommissionRule.findById(cid)
  if (!rule) throw new ApiError(404, 'Commission rule not found')
  const prev = rule.toJSON()

  for (const k of ['commissionType', 'commissionValue', 'isActive', 'notes']) {
    if (body[k] !== undefined) rule[k] = body[k]
  }
  if (body.effectiveUntil !== undefined) {
    rule.effectiveUntil = body.effectiveUntil ? new Date(body.effectiveUntil) : null
  }
  await rule.save()

  await logAdminAction({
    performedBy: actor._id,
    action: 'COMMISSION_RULE_UPDATED',
    resourceType: 'COMMISSION',
    resourceId: cid.toString(),
    previousValues: prev,
    newValues: rule.toJSON(),
    req,
  })
  return rule.toJSON()
}

/**
 * Deterministic single-rule precedence:
 * Product-specific > Seller-specific > Category-specific > Platform default %
 */
export async function resolveCommissionForItem({ sellerId, categoryId, productId, amount, at = new Date() }) {
  const dateMatch = {
    isActive: true,
    effectiveFrom: { $lte: at },
    $or: [{ effectiveUntil: null }, { effectiveUntil: { $gte: at } }],
  }

  let rule =
    (productId && (await CommissionRule.findOne({ ...dateMatch, product: productId }))) ||
    (sellerId && (await CommissionRule.findOne({ ...dateMatch, seller: sellerId, product: null, category: null }))) ||
    (categoryId && (await CommissionRule.findOne({ ...dateMatch, category: categoryId, product: null, seller: null }))) ||
    null

  if (rule) {
    const fee = rule.commissionType === COMMISSION_TYPES.FIXED
      ? Math.min(amount, rule.commissionValue)
      : Math.round((amount * rule.commissionValue) / 100)
    return {
      ruleId: rule._id.toString(),
      source: rule.product ? 'PRODUCT' : rule.seller ? 'SELLER' : 'CATEGORY',
      commissionType: rule.commissionType,
      commissionValue: rule.commissionValue,
      commissionAmount: fee,
    }
  }

  const settings = await getPlatformSettings()
  const pct = Number(settings.seller?.defaultCommissionPercent ?? 5)
  return {
    ruleId: null,
    source: 'PLATFORM_DEFAULT',
    commissionType: COMMISSION_TYPES.PERCENTAGE,
    commissionValue: pct,
    commissionAmount: Math.round((amount * pct) / 100),
  }
}

// ---------- Seller Payouts & Settlements (Demo Ledger — No Real Bank Transfers) ----------

export async function getSellerPayableBalance(sellerId) {
  const sid = ensureObjectId(sellerId, 'sellerId')
  const [deliveredOrders, existingPayouts] = await Promise.all([
    Order.find({ seller: sid, orderStatus: ORDER_STATUS.DELIVERED }),
    SellerPayout.find({ seller: sid, payoutStatus: { $ne: PAYOUT_STATUS.FAILED } }).select('orderReferences'),
  ])

  const settledOrderIds = new Set(
    existingPayouts.flatMap((p) => p.orderReferences.map((id) => id.toString())),
  )
  const unsettled = deliveredOrders.filter((o) => !settledOrderIds.has(o._id.toString()))

  let grossAmount = 0
  let commissionAmount = 0
  const breakdown = []

  for (const order of unsettled) {
    let orderCommission = 0
    for (const item of order.items) {
      const prod = await Product.findById(item.product).select('category')
      const calc = await resolveCommissionForItem({
        sellerId: sid,
        categoryId: prod?.category || null,
        productId: item.product,
        amount: item.lineTotal,
        at: order.createdAt,
      })
      orderCommission += calc.commissionAmount
    }
    grossAmount += order.subtotal
    commissionAmount += orderCommission
    breakdown.push({
      orderId: order._id.toString(),
      orderNumber: order.orderNumber,
      gross: order.subtotal,
      commission: orderCommission,
      net: Math.max(0, order.subtotal - orderCommission),
    })
  }

  return {
    sellerId: sid.toString(),
    unsettledOrdersCount: unsettled.length,
    grossAmount,
    commissionAmount,
    netPayable: Math.max(0, grossAmount - commissionAmount),
    orders: breakdown,
  }
}

export async function createSellerPayout({ sellerId, adjustments = 0, notes = '', idempotencyKey, actor, req }) {
  const sid = ensureObjectId(sellerId, 'sellerId')
  const cleanKey = String(idempotencyKey || '').trim() || undefined
  if (cleanKey) {
    const existing = await SellerPayout.findOne({ seller: sid, idempotencyKey: cleanKey })
    if (existing) return { payout: existing.toJSON(), idempotentReplay: true }
  }

  const balance = await getSellerPayableBalance(sid)
  if (!balance.unsettledOrdersCount) {
    throw new ApiError(409, 'No unsettled delivered orders available for this seller')
  }

  // Double-check no order was settled concurrently
  const orderIds = balance.orders.map((o) => ensureObjectId(o.orderId, 'orderId'))
  const duplicate = await SellerPayout.exists({
    seller: sid,
    payoutStatus: { $ne: PAYOUT_STATUS.FAILED },
    orderReferences: { $in: orderIds },
  })
  if (duplicate) {
    throw new ApiError(409, 'One or more orders are already included in an existing payout')
  }

  const adj = Number(adjustments) || 0
  const netPayable = Math.max(0, balance.grossAmount - balance.commissionAmount + adj)

  const payout = await SellerPayout.create({
    seller: sid,
    orderReferences: orderIds,
    grossAmount: balance.grossAmount,
    commissionAmount: balance.commissionAmount,
    adjustments: adj,
    netPayable,
    payoutStatus: PAYOUT_STATUS.PENDING,
    idempotencyKey: cleanKey,
    transactionReference: `DPAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    isDemoPayout: true,
    notes: String(notes || '').trim(),
    history: [{ status: PAYOUT_STATUS.PENDING, by: actor._id, note: 'Settlement created (demo ledger)' }],
  })

  await logAdminAction({
    performedBy: actor._id,
    action: 'PAYOUT_CREATED',
    resourceType: 'PAYOUT',
    resourceId: payout._id.toString(),
    newValues: { seller: sid.toString(), netPayable, orders: balance.unsettledOrdersCount },
    req,
  })

  return { payout: payout.toJSON(), idempotentReplay: false }
}

export async function listPayouts(query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const filter = {}
  if (query.seller) filter.seller = ensureObjectId(query.seller, 'seller')
  if (query.status) filter.payoutStatus = query.status

  const [items, total] = await Promise.all([
    SellerPayout.find(filter)
      .populate('seller', 'fullName business email')
      .populate('processedBy', 'fullName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    SellerPayout.countDocuments(filter),
  ])

  return { items: items.map((p) => p.toJSON()), pagination: paginatedMeta(total, page, limit) }
}

export async function updatePayoutStatus({ payoutId, status, note = '', transactionReference = '', actor, req }) {
  const pid = ensureObjectId(payoutId, 'payoutId')
  const payout = await SellerPayout.findById(pid)
  if (!payout) throw new ApiError(404, 'Payout record not found')

  const allowed = PAYOUT_TRANSITIONS[payout.payoutStatus] || []
  if (!allowed.includes(status)) {
    throw new ApiError(400, `Cannot transition payout from ${payout.payoutStatus} to ${status}`)
  }

  const prev = { payoutStatus: payout.payoutStatus }
  payout.payoutStatus = status
  if (transactionReference) payout.transactionReference = String(transactionReference).trim()
  payout.processedBy = actor._id
  payout.processedAt = new Date()
  payout.history.push({ status, by: actor._id, note: String(note || `Updated to ${status} (demo ledger)`) })
  await payout.save()

  await logAdminAction({
    performedBy: actor._id,
    action: `PAYOUT_${status}`,
    resourceType: 'PAYOUT',
    resourceId: payout._id.toString(),
    previousValues: prev,
    newValues: { payoutStatus: status, transactionReference: payout.transactionReference },
    req,
  })

  return payout.toJSON()
}
