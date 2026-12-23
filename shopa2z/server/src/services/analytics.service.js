import { ORDER_STATUS } from '../constants/commerce.js'
import { DELIVERY_STATUS } from '../constants/operations.js'
import { Delivery } from '../models/Delivery.js'
import { InventoryLog } from '../models/InventoryLog.js'
import { Order } from '../models/Order.js'
import { Product } from '../models/Product.js'
import { ProductVariant } from '../models/ProductVariant.js'
import { Refund } from '../models/Refund.js'
import { ReturnRequest } from '../models/ReturnRequest.js'
import { SellerPayout } from '../models/SellerPayout.js'

function dateMatch(query = {}, field = 'createdAt') {
  if (!query.from && !query.to) return {}
  const range = {}
  if (query.from) range.$gte = new Date(query.from)
  if (query.to) range.$lte = new Date(query.to)
  return { [field]: range }
}

export async function getSalesAnalytics(query = {}) {
  const match = { ...dateMatch(query), orderStatus: { $ne: ORDER_STATUS.CANCELLED } }
  const [summary, daily, monthly, yearly] = await Promise.all([
    Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          grossSales: { $sum: '$subtotal' },
          discounts: { $sum: '$discount' },
          deliveryCharges: { $sum: '$deliveryCharge' },
          netSales: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
          averageOrderValue: { $avg: '$totalAmount' },
        },
      },
      { $project: { _id: 0 } },
    ]),
    Order.aggregate([
      { $match: match },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, period: '$_id', revenue: 1, orders: 1 } },
    ]),
    Order.aggregate([
      { $match: match },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, period: '$_id', revenue: 1, orders: 1 } },
    ]),
    Order.aggregate([
      { $match: match },
      { $group: { _id: { $dateToString: { format: '%Y', date: '$createdAt' } }, revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, period: '$_id', revenue: 1, orders: 1 } },
    ]),
  ])

  return {
    summary: summary[0] || { grossSales: 0, discounts: 0, deliveryCharges: 0, netSales: 0, orders: 0, averageOrderValue: 0 },
    daily,
    monthly,
    yearly,
  }
}

export async function getOrderAnalytics(query = {}) {
  const match = dateMatch(query)
  const [byStatus, returnCount] = await Promise.all([
    Order.aggregate([{ $match: match }, { $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
    ReturnRequest.countDocuments(match),
  ])
  const map = Object.fromEntries(byStatus.map((b) => [b._id, b.count]))
  const totalOrders = byStatus.reduce((s, b) => s + b.count, 0)
  return {
    totalOrders,
    completedOrders: map[ORDER_STATUS.DELIVERED] || 0,
    cancelledOrders: map[ORDER_STATUS.CANCELLED] || 0,
    pendingOrders: (map[ORDER_STATUS.PENDING] || 0) + (map[ORDER_STATUS.CONFIRMED] || 0),
    returnCount,
    returnRatePercent: totalOrders ? Number(((returnCount / totalOrders) * 100).toFixed(2)) : 0,
    byStatus: map,
  }
}

export async function getProductAnalytics(query = {}) {
  const match = { ...dateMatch(query), orderStatus: { $ne: ORDER_STATUS.CANCELLED } }
  const [bestSelling, categoryPerf, availability] = await Promise.all([
    Order.aggregate([
      { $match: match },
      { $unwind: '$items' },
      { $group: { _id: '$items.product', name: { $first: '$items.name' }, unitsSold: { $sum: '$items.quantity' }, revenue: { $sum: '$items.lineTotal' } } },
      { $sort: { revenue: -1 } },
      { $limit: 10 },
      { $project: { _id: 0, productId: '$_id', name: 1, unitsSold: 1, revenue: 1 } },
    ]),
    Order.aggregate([
      { $match: match },
      { $unwind: '$items' },
      { $lookup: { from: 'products', localField: 'items.product', foreignField: '_id', as: 'prod' } },
      { $unwind: { path: '$prod', preserveNullAndEmptyArrays: true } },
      { $lookup: { from: 'categories', localField: 'prod.category', foreignField: '_id', as: 'cat' } },
      { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
      { $group: { _id: '$cat.name', revenue: { $sum: '$items.lineTotal' }, units: { $sum: '$items.quantity' } } },
      { $sort: { revenue: -1 } },
      { $project: { _id: 0, category: { $ifNull: ['$_id', 'Uncategorized'] }, revenue: 1, units: 1 } },
    ]),
    Product.aggregate([{ $group: { _id: '$approvalStatus', count: { $sum: 1 } } }]),
  ])

  const soldIds = bestSelling.map((b) => b.productId)
  const lowPerforming = await Product.find({ _id: { $nin: soldIds }, isActive: true })
    .select('name basePrice popularity')
    .sort({ popularity: 1 })
    .limit(10)

  return {
    bestSelling,
    lowPerforming: lowPerforming.map((p) => p.toJSON()),
    categoryPerformance: categoryPerf,
    availability: Object.fromEntries(availability.map((a) => [a._id, a.count])),
  }
}

export async function getSellerAnalytics(query = {}) {
  const match = { ...dateMatch(query), orderStatus: { $ne: ORDER_STATUS.CANCELLED } }
  const [sales, payouts] = await Promise.all([
    Order.aggregate([
      { $match: match },
      { $group: { _id: '$seller', orders: { $sum: 1 }, grossSales: { $sum: '$subtotal' } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'seller' } },
      { $unwind: { path: '$seller', preserveNullAndEmptyArrays: true } },
      { $project: { _id: 0, sellerId: '$_id', name: { $ifNull: ['$seller.business', '$seller.fullName'] }, orders: 1, grossSales: 1 } },
      { $sort: { grossSales: -1 } },
    ]),
    SellerPayout.aggregate([
      { $group: { _id: '$payoutStatus', count: { $sum: 1 }, totalNet: { $sum: '$netPayable' }, totalCommission: { $sum: '$commissionAmount' } } },
      { $project: { _id: 0, status: '$_id', count: 1, totalNet: 1, totalCommission: 1 } },
    ]),
  ])
  return { sellers: sales, payoutSummary: payouts }
}

export async function getInventoryAnalytics(query = {}) {
  const [stock, movements] = await Promise.all([
    ProductVariant.aggregate([
      { $match: { isActive: true } },
      { $project: { stockQuantity: 1, reservedQuantity: 1, available: { $max: [0, { $subtract: ['$stockQuantity', '$reservedQuantity'] }] }, reorderPoint: 1 } },
      {
        $group: {
          _id: null,
          totalVariants: { $sum: 1 },
          totalStock: { $sum: '$stockQuantity' },
          totalReserved: { $sum: '$reservedQuantity' },
          totalAvailable: { $sum: '$available' },
          outOfStock: { $sum: { $cond: [{ $lte: ['$available', 0] }, 1, 0] } },
          lowStock: { $sum: { $cond: [{ $and: [{ $gt: ['$available', 0] }, { $lte: ['$available', '$reorderPoint'] }] }, 1, 0] } },
        },
      },
      { $project: { _id: 0 } },
    ]),
    InventoryLog.aggregate([
      { $match: dateMatch(query) },
      { $group: { _id: '$transactionType', events: { $sum: 1 }, netChange: { $sum: '$quantityChanged' } } },
      { $project: { _id: 0, transactionType: '$_id', events: 1, netChange: 1 } },
    ]),
  ])
  return {
    stock: stock[0] || { totalVariants: 0, totalStock: 0, totalReserved: 0, totalAvailable: 0, outOfStock: 0, lowStock: 0 },
    movements,
  }
}

export async function getDeliveryAnalytics(query = {}) {
  const match = dateMatch(query)
  const [counts, durations] = await Promise.all([
    Delivery.aggregate([{ $match: match }, { $group: { _id: '$deliveryStatus', count: { $sum: 1 } } }]),
    Delivery.aggregate([
      { $match: { ...match, deliveryStatus: DELIVERY_STATUS.DELIVERED, pickedUpAt: { $ne: null }, deliveredAt: { $ne: null } } },
      { $project: { durationMs: { $subtract: ['$deliveredAt', '$pickedUpAt'] } } },
      { $group: { _id: null, avgDurationMs: { $avg: '$durationMs' }, count: { $sum: 1 } } },
    ]),
  ])
  const map = Object.fromEntries(counts.map((c) => [c._id, c.count]))
  const avgMs = durations[0]?.avgDurationMs || 0
  return {
    completed: map[DELIVERY_STATUS.DELIVERED] || 0,
    failed: map[DELIVERY_STATUS.FAILED] || 0,
    averageDeliveryMinutes: avgMs ? Number((avgMs / 60000).toFixed(2)) : 0,
    byStatus: map,
  }
}

export async function getReturnAnalytics(query = {}) {
  const match = dateMatch(query)
  const [byStatus, refunds] = await Promise.all([
    ReturnRequest.aggregate([{ $match: match }, { $group: { _id: '$returnStatus', count: { $sum: 1 } } }]),
    Refund.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } }]),
  ])
  return {
    byStatus: Object.fromEntries(byStatus.map((b) => [b._id, b.count])),
    refunds: refunds.map((r) => ({ status: r._id, count: r.count, amount: r.amount })),
  }
}
