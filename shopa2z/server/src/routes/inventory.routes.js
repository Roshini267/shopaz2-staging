import { Router } from 'express'
import { INVENTORY_TX } from '../constants/commerce.js'
import { ADMIN_ROLES, ROLES } from '../constants/roles.js'
import { requireActiveAccount, requireAuth, requireRole } from '../middleware/auth.js'
import { verifyCsrf } from '../middleware/csrf.js'
import * as inventoryService from '../services/inventory.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()
const MANAGERS = [ROLES.SELLER, ROLES.FARMER, ...ADMIN_ROLES]

router.use(requireAuth, requireRole(...MANAGERS), requireActiveAccount)

router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const data = await inventoryService.getInventoryOverview(req.user, req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.get(
  '/low-stock',
  asyncHandler(async (req, res) => {
    const data = await inventoryService.getStockAlerts(req.user, 'low', req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.get(
  '/out-of-stock',
  asyncHandler(async (req, res) => {
    const data = await inventoryService.getStockAlerts(req.user, 'out', req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.get(
  '/logs',
  asyncHandler(async (req, res) => {
    const data = await inventoryService.getInventoryLogs(req.user, req.query)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.get(
  '/report',
  asyncHandler(async (req, res) => {
    const data = await inventoryService.getInventoryReport(req.user)
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.post(
  '/stock-in',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const data = await inventoryService.addStock({
      variantId: req.body?.variantId,
      quantity: req.body?.quantity,
      transactionType: req.body?.transactionType === INVENTORY_TX.RETURN_RESTOCK
        ? INVENTORY_TX.RETURN_RESTOCK
        : INVENTORY_TX.PURCHASE,
      reason: req.body?.reason,
      referenceType: req.body?.referenceType || 'PURCHASE',
      referenceId: req.body?.referenceId || '',
      actor: req.user,
    })
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.post(
  '/adjust',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const data = await inventoryService.adjustStock({
      variantId: req.body?.variantId,
      delta: req.body?.delta,
      transactionType: INVENTORY_TX.MANUAL_ADJUSTMENT,
      reason: req.body?.reason,
      referenceType: 'MANUAL',
      referenceId: req.body?.referenceId || '',
      actor: req.user,
    })
    res.status(200).json({ status: 'ok', ...data })
  }),
)

router.patch(
  '/reorder-point/:variantId',
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const variant = await inventoryService.updateReorderPoint({
      variantId: req.params.variantId,
      reorderPoint: req.body?.reorderPoint,
      actor: req.user,
    })
    res.status(200).json({ status: 'ok', variant })
  }),
)

export default router
