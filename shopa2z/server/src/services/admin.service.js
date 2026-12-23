import { ORDER_STATUS } from '../constants/commerce.js'
import { PAYOUT_STATUS } from '../constants/governance.js'
import { RETURN_STATUS } from '../constants/operations.js'
import { ACCOUNT_STATUS, ALL_ACCOUNT_STATUSES, ALL_ROLES, ROLES } from '../constants/roles.js'
import { AuditLog } from '../models/AuditLog.js'
import { Category } from '../models/Category.js'
import { Delivery } from '../models/Delivery.js'
import { DeliveryPartner } from '../models/DeliveryPartner.js'
import { Order } from '../models/Order.js'
import { Product } from '../models/Product.js'
import { ProductVariant } from '../models/ProductVariant.js'
import { RefreshToken } from '../models/RefreshToken.js'
import { ReturnRequest } from '../models/ReturnRequest.js'
import { SellerPayout } from '../models/SellerPayout.js'
import { User } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId, escapeRegex, paginatedMeta, parsePagination } from '../utils/slug.js'
import { logAdminAction } from './audit.service.js'

const isSuperAdmin = (u) => u?.role === ROLES.SUPER_ADMIN
const isAdminRole = (r) => r === ROLES.ADMIN || r === ROLES.SUPER_ADMIN

export async function getDashboardOverview(query = {}) {
  const dateFilter = {}
  if (query.from || query.to) {
    dateFilter.createdAt = {}
    if (query.from) dateFilter.createdAt.$gte = new Date(query.from)
    if (query.to) dateFilter.createdAt.$lte = new Date(query.to)
  }

  const [
    roleCounts,
    totalProducts,
    totalCategories,
    orderAgg,
    pendingPayoutsAgg,
    pendingReturns,
    lowStockCount,
    recentOrders,
    recentActivities,
    sellerPerformance,
    deliveryAgg,
  ] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Product.countDocuments({ isActive: true }),
    Category.countDocuments({ isActive: true }),
    Order.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$orderStatus',
          count: { $sum: 1 },
          sales: { $sum: '$totalAmount' },
        },
      },
    ]),
    SellerPayout.aggregate([
      { $match: { payoutStatus: { $in: [PAYOUT_STATUS.PENDING, PAYOUT_STATUS.APPROVED, PAYOUT_STATUS.PROCESSING] } } },
      { $group: { _id: null, count: { $sum: 1 }, amount: { $sum: '$netPayable' } } },
    ]),
    ReturnRequest.countDocuments({ returnStatus: { $in: [RETURN_STATUS.REQUESTED, RETURN_STATUS.UNDER_REVIEW] } }),
    ProductVariant.countDocuments({
      isActive: true,
      $expr: {
        $and: [
          { $gt: [{ $subtract: ['$stockQuantity', '$reservedQuantity'] }, 0] },
          { $lte: [{ $subtract: ['$stockQuantity', '$reservedQuantity'] }, '$reorderPoint'] },
        ],
      },
    }),
    Order.find(dateFilter)
      .populate('customer', 'fullName')
      .populate('seller', 'fullName business')
      .sort({ createdAt: -1 })
      .limit(8),
    AuditLog.find().populate('performedBy', 'fullName role').sort({ createdAt: -1 }).limit(10),
    Order.aggregate([
      { $match: { ...dateFilter, orderStatus: { $ne: ORDER_STATUS.CANCELLED } } },
      { $group: { _id: '$seller', orders: { $sum: 1 }, sales: { $sum: '$subtotal' } } },
      { $sort: { sales: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'seller' } },
      { $unwind: { path: '$seller', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          sellerId: '$_id',
          sellerName: { $ifNull: ['$seller.business', '$seller.fullName'] },
          orders: 1,
          sales: 1,
        },
      },
    ]),
    Delivery.aggregate([{ $group: { _id: '$deliveryStatus', count: { $sum: 1 } } }]),
  ])

  const roles = Object.fromEntries(roleCounts.map((r) => [r._id, r.count]))
  const byStatus = Object.fromEntries(orderAgg.map((o) => [o._id, o]))
  const totalOrders = orderAgg.reduce((s, o) => s + o.count, 0)
  const totalSales = orderAgg
    .filter((o) => o._id !== ORDER_STATUS.CANCELLED)
    .reduce((s, o) => s + o.sales, 0)

  return {
    counts: {
      totalCustomers: roles[ROLES.CUSTOMER] || 0,
      totalSellers: (roles[ROLES.SELLER] || 0) + (roles[ROLES.FARMER] || 0),
      totalDeliveryPartners: roles[ROLES.DELIVERY_PARTNER] || 0,
      totalProducts,
      totalCategories,
      totalOrders,
      pendingOrders: (byStatus[ORDER_STATUS.PENDING]?.count || 0) + (byStatus[ORDER_STATUS.CONFIRMED]?.count || 0),
      completedOrders: byStatus[ORDER_STATUS.DELIVERED]?.count || 0,
      cancelledOrders: byStatus[ORDER_STATUS.CANCELLED]?.count || 0,
      totalSales,
      pendingPayoutsCount: pendingPayoutsAgg[0]?.count || 0,
      pendingPayoutsAmount: pendingPayoutsAgg[0]?.amount || 0,
      pendingReturns,
      lowStockProducts: lowStockCount,
    },
    orderStats: byStatus,
    deliveryStats: Object.fromEntries(deliveryAgg.map((d) => [d._id, d.count])),
    sellerPerformance,
    recentOrders: recentOrders.map((o) => o.toJSON()),
    recentActivities: recentActivities.map((a) => a.toJSON()),
  }
}

// ---------- User Management ----------

export async function listUsers(query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const filter = {}
  if (query.role) filter.role = query.role.toUpperCase()
  if (query.status) filter.accountStatus = query.status.toUpperCase()
  if (query.search) {
    const re = new RegExp(escapeRegex(query.search.trim()), 'i')
    filter.$or = [{ fullName: re }, { email: re }, { phone: re }, { business: re }]
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ])

  return {
    items: users.map((u) => u.toPublicJSON()),
    pagination: paginatedMeta(total, page, limit),
  }
}

export async function getUserDetails(userId) {
  const uid = ensureObjectId(userId, 'userId')
  const user = await User.findById(uid)
  if (!user) throw new ApiError(404, 'User not found')

  const [orderCount, auditActivity, partnerProfile] = await Promise.all([
    Order.countDocuments({ $or: [{ customer: uid }, { seller: uid }] }),
    AuditLog.find({ resourceId: uid.toString() }).sort({ createdAt: -1 }).limit(15),
    user.role === ROLES.DELIVERY_PARTNER ? DeliveryPartner.findOne({ user: uid }) : null,
  ])

  return {
    user: user.toPublicJSON(),
    orderCount,
    partnerProfile: partnerProfile ? partnerProfile.toJSON() : null,
    activity: auditActivity.map((a) => a.toJSON()),
  }
}

export async function updateUserStatus({ userId, accountStatus, actor, req }) {
  const uid = ensureObjectId(userId, 'userId')
  if (!ALL_ACCOUNT_STATUSES.includes(accountStatus)) {
    throw new ApiError(400, `Invalid accountStatus. Use: ${ALL_ACCOUNT_STATUSES.join(', ')}`)
  }
  const target = await User.findById(uid)
  if (!target) throw new ApiError(404, 'User not found')

  if (target._id.toString() === actor._id.toString()) {
    throw new ApiError(400, 'You cannot change your own account status')
  }
  if (isAdminRole(target.role) && !isSuperAdmin(actor)) {
    throw new ApiError(403, 'Only a Super Admin can modify administrator accounts')
  }

  const previous = { accountStatus: target.accountStatus }
  target.accountStatus = accountStatus
  await target.save()

  if (accountStatus === ACCOUNT_STATUS.SUSPENDED || accountStatus === ACCOUNT_STATUS.DEACTIVATED) {
    await RefreshToken.updateMany({ userId: target._id, revokedAt: null }, { $set: { revokedAt: new Date() } })
  }

  await logAdminAction({
    performedBy: actor._id,
    action: `USER_STATUS_${accountStatus}`,
    resourceType: 'USER',
    resourceId: target._id.toString(),
    previousValues: previous,
    newValues: { accountStatus },
    req,
  })

  return target.toPublicJSON()
}

export async function updateUserRole({ userId, role, actor, req }) {
  const uid = ensureObjectId(userId, 'userId')
  if (!ALL_ROLES.includes(role)) {
    throw new ApiError(400, `Invalid role. Use: ${ALL_ROLES.join(', ')}`)
  }
  const target = await User.findById(uid)
  if (!target) throw new ApiError(404, 'User not found')

  if (target._id.toString() === actor._id.toString()) {
    throw new ApiError(403, 'Administrators cannot promote or change their own role')
  }
  if (!isSuperAdmin(actor)) {
    throw new ApiError(403, 'Only a Super Admin can change user roles')
  }

  const previous = { role: target.role }
  target.role = role
  await target.save()

  await logAdminAction({
    performedBy: actor._id,
    action: 'USER_ROLE_CHANGED',
    resourceType: 'USER',
    resourceId: target._id.toString(),
    previousValues: previous,
    newValues: { role },
    req,
  })

  return target.toPublicJSON()
}

// ---------- Seller Management ----------

export async function listSellers(query = {}) {
  const { page, limit, skip } = parsePagination(query)
  const filter = { role: { $in: [ROLES.SELLER, ROLES.FARMER] } }
  if (query.status) filter.accountStatus = query.status.toUpperCase()
  if (query.search) {
    const re = new RegExp(escapeRegex(query.search.trim()), 'i')
    filter.$or = [{ fullName: re }, { email: re }, { business: re }]
  }

  const [sellers, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ])

  const ids = sellers.map((s) => s._id)
  const [productCounts, salesAgg] = await Promise.all([
    Product.aggregate([{ $match: { seller: { $in: ids } } }, { $group: { _id: '$seller', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { seller: { $in: ids }, orderStatus: { $ne: ORDER_STATUS.CANCELLED } } },
      { $group: { _id: '$seller', orders: { $sum: 1 }, revenue: { $sum: '$subtotal' } } },
    ]),
  ])

  const pMap = new Map(productCounts.map((r) => [r._id.toString(), r.count]))
  const sMap = new Map(salesAgg.map((r) => [r._id.toString(), r]))

  return {
    items: sellers.map((s) => ({
      ...s.toPublicJSON(),
      productCount: pMap.get(s._id.toString()) || 0,
      orderCount: sMap.get(s._id.toString())?.orders || 0,
      grossSales: sMap.get(s._id.toString())?.revenue || 0,
    })),
    pagination: paginatedMeta(total, page, limit),
  }
}

export async function getSellerSummary(sellerId) {
  const sid = ensureObjectId(sellerId, 'sellerId')
  const seller = await User.findById(sid)
  if (!seller || ![ROLES.SELLER, ROLES.FARMER].includes(seller.role)) {
    throw new ApiError(404, 'Seller not found')
  }

  const [products, orders, payouts] = await Promise.all([
    Product.find({ seller: sid }).select('name basePrice approvalStatus isActive').sort({ createdAt: -1 }).limit(50),
    Order.find({ seller: sid }).select('orderNumber orderStatus subtotal totalAmount createdAt').sort({ createdAt: -1 }).limit(50),
    SellerPayout.find({ seller: sid }).sort({ createdAt: -1 }).limit(20),
  ])

  return {
    seller: seller.toPublicJSON(),
    products: products.map((p) => p.toJSON()),
    orders: orders.map((o) => o.toJSON()),
    payouts: payouts.map((p) => p.toJSON()),
  }
}

export async function reviewSellerStatus({ sellerId, action, note = '', actor, req }) {
  const map = {
    APPROVE: ACCOUNT_STATUS.ACTIVE,
    REACTIVATE: ACCOUNT_STATUS.ACTIVE,
    REJECT: ACCOUNT_STATUS.DEACTIVATED,
    SUSPEND: ACCOUNT_STATUS.SUSPENDED,
  }
  const nextStatus = map[String(action || '').toUpperCase()]
  if (!nextStatus) throw new ApiError(400, 'Action must be APPROVE, REJECT, SUSPEND, or REACTIVATE')

  const seller = await User.findById(ensureObjectId(sellerId, 'sellerId'))
  if (!seller || ![ROLES.SELLER, ROLES.FARMER].includes(seller.role)) {
    throw new ApiError(404, 'Seller not found')
  }

  const prev = { accountStatus: seller.accountStatus }
  seller.accountStatus = nextStatus
  await seller.save()

  if (nextStatus === ACCOUNT_STATUS.SUSPENDED || nextStatus === ACCOUNT_STATUS.DEACTIVATED) {
    await RefreshToken.updateMany({ userId: seller._id, revokedAt: null }, { $set: { revokedAt: new Date() } })
  }

  await logAdminAction({
    performedBy: actor._id,
    action: `SELLER_${String(action).toUpperCase()}`,
    resourceType: 'SELLER',
    resourceId: seller._id.toString(),
    previousValues: prev,
    newValues: { accountStatus: nextStatus, note },
    req,
  })

  return seller.toPublicJSON()
}
