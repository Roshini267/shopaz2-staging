import { Router } from 'express'
import { ADMIN_ROLES } from '../constants/roles.js'
import { requireActiveAccount, requireAuth, requireRole } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as adminService from '../services/admin.service.js'
import * as analyticsService from '../services/analytics.service.js'
import * as auditService from '../services/audit.service.js'
import * as governanceService from '../services/governance.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

// All routes under /api/v1/admin require authenticated, active ADMIN or SUPER_ADMIN
router.use(requireAuth, requireRole(...ADMIN_ROLES), requireActiveAccount)

// Dashboard overview
router.get('/dashboard', asyncHandler(async (req, res) => {
  const data = await adminService.getDashboardOverview(req.query)
  res.status(200).json({ status: 'ok', ...data })
}))

// Users management (POST /admin/users stays in protected.routes.js for provisioning)
router.get('/users', asyncHandler(async (req, res) => {
  const data = await adminService.listUsers(req.query)
  res.status(200).json({ status: 'ok', ...data })
}))
router.get('/users/:id', asyncHandler(async (req, res) => {
  const data = await adminService.getUserDetails(req.params.id)
  res.status(200).json({ status: 'ok', ...data })
}))
router.patch('/users/:id/status', verifyCsrf, asyncHandler(async (req, res) => {
  const user = await adminService.updateUserStatus({
    userId: req.params.id,
    accountStatus: req.body?.accountStatus,
    actor: req.user,
    req,
  })
  res.status(200).json({ status: 'ok', user })
}))
router.patch('/users/:id/role', verifyCsrf, asyncHandler(async (req, res) => {
  const user = await adminService.updateUserRole({
    userId: req.params.id,
    role: req.body?.role,
    actor: req.user,
    req,
  })
  res.status(200).json({ status: 'ok', user })
}))

// Seller management
router.get('/sellers', asyncHandler(async (req, res) => {
  const data = await adminService.listSellers(req.query)
  res.status(200).json({ status: 'ok', ...data })
}))
router.get('/sellers/:id', asyncHandler(async (req, res) => {
  const data = await adminService.getSellerSummary(req.params.id)
  res.status(200).json({ status: 'ok', ...data })
}))
router.patch('/sellers/:id/status', verifyCsrf, asyncHandler(async (req, res) => {
  const seller = await adminService.reviewSellerStatus({
    sellerId: req.params.id,
    action: req.body?.action,
    note: req.body?.note,
    actor: req.user,
    req,
  })
  res.status(200).json({ status: 'ok', seller })
}))

// Banners management
router.get('/banners', asyncHandler(async (req, res) => {
  const items = await governanceService.listBanners(req.query, false)
  res.status(200).json({ status: 'ok', items })
}))
router.post('/banners', verifyCsrf, asyncHandler(async (req, res) => {
  const banner = await governanceService.createBanner(req.body || {}, req.user, req)
  res.status(201).json({ status: 'ok', banner })
}))
router.patch('/banners/:id', verifyCsrf, asyncHandler(async (req, res) => {
  const banner = await governanceService.updateBanner(req.params.id, req.body || {}, req.user, req)
  res.status(200).json({ status: 'ok', banner })
}))
router.delete('/banners/:id', verifyCsrf, asyncHandler(async (req, res) => {
  const result = await governanceService.deleteBanner(req.params.id, req.user, req)
  res.status(200).json({ status: 'ok', ...result })
}))

// Commissions management
router.get('/commissions', asyncHandler(async (_req, res) => {
  const items = await governanceService.listCommissionRules()
  res.status(200).json({ status: 'ok', items })
}))
router.post('/commissions', verifyCsrf, asyncHandler(async (req, res) => {
  const rule = await governanceService.createCommissionRule(req.body || {}, req.user, req)
  res.status(201).json({ status: 'ok', rule })
}))
router.patch('/commissions/:id', verifyCsrf, asyncHandler(async (req, res) => {
  const rule = await governanceService.updateCommissionRule(req.params.id, req.body || {}, req.user, req)
  res.status(200).json({ status: 'ok', rule })
}))
router.post('/commissions/calculate', asyncHandler(async (req, res) => {
  const result = await governanceService.resolveCommissionForItem({
    sellerId: req.body?.sellerId || null,
    categoryId: req.body?.categoryId || null,
    productId: req.body?.productId || null,
    amount: Number(req.body?.amount) || 0,
  })
  res.status(200).json({ status: 'ok', ...result })
}))

// Payouts & Settlements (demo ledger — no real bank transfers)
router.get('/payouts', asyncHandler(async (req, res) => {
  const data = await governanceService.listPayouts(req.query)
  res.status(200).json({ status: 'ok', ...data })
}))
router.get('/payouts/seller/:sellerId/balance', asyncHandler(async (req, res) => {
  const balance = await governanceService.getSellerPayableBalance(req.params.sellerId)
  res.status(200).json({ status: 'ok', ...balance })
}))
router.post('/payouts', verifyCsrf, asyncHandler(async (req, res) => {
  const result = await governanceService.createSellerPayout({
    sellerId: req.body?.sellerId,
    adjustments: req.body?.adjustments,
    notes: req.body?.notes,
    idempotencyKey: req.get('idempotency-key') || req.body?.idempotencyKey,
    actor: req.user,
    req,
  })
  res.status(result.idempotentReplay ? 200 : 201).json({ status: 'ok', ...result })
}))
router.patch('/payouts/:id/status', verifyCsrf, asyncHandler(async (req, res) => {
  const payout = await governanceService.updatePayoutStatus({
    payoutId: req.params.id,
    status: req.body?.status,
    note: req.body?.note,
    transactionReference: req.body?.transactionReference,
    actor: req.user,
    req,
  })
  res.status(200).json({ status: 'ok', payout })
}))

// Platform Settings
router.get('/settings', asyncHandler(async (_req, res) => {
  const settings = await governanceService.getPlatformSettings()
  res.status(200).json({ status: 'ok', settings })
}))
router.patch('/settings', verifyCsrf, asyncHandler(async (req, res) => {
  const settings = await governanceService.updatePlatformSettings(req.body || {}, req.user, req)
  res.status(200).json({ status: 'ok', settings })
}))

// Analytics & Reports
router.get('/analytics/sales', asyncHandler(async (req, res) => {
  res.status(200).json({ status: 'ok', ...(await analyticsService.getSalesAnalytics(req.query)) })
}))
router.get('/analytics/orders', asyncHandler(async (req, res) => {
  res.status(200).json({ status: 'ok', ...(await analyticsService.getOrderAnalytics(req.query)) })
}))
router.get('/analytics/products', asyncHandler(async (req, res) => {
  res.status(200).json({ status: 'ok', ...(await analyticsService.getProductAnalytics(req.query)) })
}))
router.get('/analytics/sellers', asyncHandler(async (req, res) => {
  res.status(200).json({ status: 'ok', ...(await analyticsService.getSellerAnalytics(req.query)) })
}))
router.get('/analytics/inventory', asyncHandler(async (req, res) => {
  res.status(200).json({ status: 'ok', ...(await analyticsService.getInventoryAnalytics(req.query)) })
}))
router.get('/analytics/deliveries', asyncHandler(async (req, res) => {
  res.status(200).json({ status: 'ok', ...(await analyticsService.getDeliveryAnalytics(req.query)) })
}))
router.get('/analytics/returns', asyncHandler(async (req, res) => {
  res.status(200).json({ status: 'ok', ...(await analyticsService.getReturnAnalytics(req.query)) })
}))

// Audit Logs (read-only)
router.get('/audit-logs', asyncHandler(async (req, res) => {
  const data = await auditService.listAuditLogs(req.query)
  res.status(200).json({ status: 'ok', ...data })
}))

export default router
