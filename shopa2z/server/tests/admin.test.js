import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import bcrypt from 'bcryptjs'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.JWT_ACCESS_SECRET = 'test-admin-secret-key-not-used-in-production-32bytes'
process.env.BCRYPT_ROUNDS = '4'
process.env.COOKIE_SECURE = 'false'

const { default: app } = await import('../src/app.js')
const { env } = await import('../src/config/environment.js')
const { APPROVAL_STATUS, ORDER_STATUS } = await import('../src/constants/commerce.js')
const { COMMISSION_TYPES, PAYOUT_STATUS } = await import('../src/constants/governance.js')
const { ACCOUNT_STATUS, ROLES } = await import('../src/constants/roles.js')
const { User } = await import('../src/models/User.js')
const { RefreshToken } = await import('../src/models/RefreshToken.js')
const { Category } = await import('../src/models/Category.js')
const { Product } = await import('../src/models/Product.js')
const { ProductVariant } = await import('../src/models/ProductVariant.js')
const { Order } = await import('../src/models/Order.js')
const { Banner } = await import('../src/models/Banner.js')
const { CommissionRule } = await import('../src/models/CommissionRule.js')
const { SellerPayout } = await import('../src/models/SellerPayout.js')
const { PlatformSettings } = await import('../src/models/PlatformSettings.js')
const { AuditLog } = await import('../src/models/AuditLog.js')

function extractCookies(res) {
  const map = {}
  for (const line of res.headers['set-cookie'] || []) {
    const [pair] = line.split(';')
    const eq = pair.indexOf('=')
    if (eq > 0) map[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim()
  }
  return map
}

function authAgent(cookies) {
  const cookieHeader = Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; ')
  const csrf = cookies[env.cookie.csrfName]
  return {
    get: (url) => request(app).get(url).set('Cookie', cookieHeader),
    post: (url) => request(app).post(url).set('Cookie', cookieHeader).set('X-CSRF-Token', csrf),
    patch: (url) => request(app).patch(url).set('Cookie', cookieHeader).set('X-CSRF-Token', csrf),
    del: (url) => request(app).delete(url).set('Cookie', cookieHeader).set('X-CSRF-Token', csrf),
  }
}

async function createAndLogin({ fullName, email, role, accountStatus = ACCOUNT_STATUS.ACTIVE, business }) {
  const passwordHash = await bcrypt.hash('Password123', 4)
  const user = await User.create({ fullName, email, passwordHash, role, accountStatus, business })
  const res = await request(app)
    .post('/api/v1/auth/login')
    .send({ identifier: email, password: 'Password123' })
    .expect(200)
  return { user, api: authAgent(extractCookies(res)) }
}

const SAMPLE_ADDRESS = {
  label: 'Home',
  name: 'Asha Rao',
  phone: '9876543210',
  line: '12 Gandhi Road',
  city: 'Kuppam',
  state: 'Andhra Pradesh',
  pincode: '517425',
}

let mongoServer
let superAdmin, admin, seller, pendingSeller, customer, category, product, variant

before(async () => {
  mongoServer = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } })
  await mongoose.connect(mongoServer.getUri())
})

after(async () => {
  await mongoose.disconnect()
  if (mongoServer) await mongoServer.stop()
})

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    RefreshToken.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    ProductVariant.deleteMany({}),
    Order.deleteMany({}),
    Banner.deleteMany({}),
    CommissionRule.deleteMany({}),
    SellerPayout.deleteMany({}),
    PlatformSettings.deleteMany({}),
    AuditLog.deleteMany({}),
  ])

  superAdmin = await createAndLogin({ fullName: 'Super Root', email: 'super@adm.test', role: ROLES.SUPER_ADMIN })
  admin = await createAndLogin({ fullName: 'Admin One', email: 'admin@adm.test', role: ROLES.ADMIN })
  seller = await createAndLogin({ fullName: 'Priya Seller', email: 'seller@adm.test', role: ROLES.SELLER, business: 'Priya Store' })
  pendingSeller = await createAndLogin({
    fullName: 'Pending Seller',
    email: 'pending@adm.test',
    role: ROLES.SELLER,
    accountStatus: ACCOUNT_STATUS.PENDING_VERIFICATION,
    business: 'Pending Shop',
  })
  customer = await createAndLogin({ fullName: 'Cust One', email: 'cust@adm.test', role: ROLES.CUSTOMER })

  const catRes = await admin.api.post('/api/v1/categories').send({ name: 'Mobiles' }).expect(201)
  category = catRes.body.category
  const prodRes = await seller.api.post('/api/v1/products').send({
    name: 'Nova 5G',
    category: category.id,
    basePrice: 10000,
  }).expect(201)
  product = prodRes.body.product
  await admin.api.patch(`/api/v1/products/${product.id}/approval`).send({ approvalStatus: APPROVAL_STATUS.APPROVED }).expect(200)
  const varRes = await seller.api.post(`/api/v1/products/${product.id}/variants`).send({
    sku: 'NOVA-ADM-1',
    price: 10000,
    stockQuantity: 10,
    reorderPoint: 12, // intentionally low-stock for dashboard alert
  }).expect(201)
  variant = varRes.body.variant

  // Place and deliver one order worth 10,000
  const oRes = await customer.api.post('/api/v1/orders').send({
    deliveryAddress: SAMPLE_ADDRESS,
    items: [{ productId: product.id, variantId: variant._id, quantity: 1 }],
  }).expect(201)
  await Order.findByIdAndUpdate(oRes.body.orders[0].id, { orderStatus: ORDER_STATUS.DELIVERED })
})

describe('ShopEZ Phase 6 Admin Governance, Payouts, Settings & Analytics', () => {
  it('1-5. Dashboard aggregations, user management, suspension, self-escalation block, and seller approval', async () => {
    // Unauthorized non-admin blocked
    await customer.api.get('/api/v1/admin/dashboard').expect(403)
    await seller.api.get('/api/v1/admin/dashboard').expect(403)

    // 1. Dashboard returns real DB aggregations
    const dash = await admin.api.get('/api/v1/admin/dashboard').expect(200)
    assert.equal(dash.body.counts.totalCustomers, 1)
    assert.equal(dash.body.counts.totalSellers, 2)
    assert.equal(dash.body.counts.completedOrders, 1)
    assert.equal(dash.body.counts.totalSales, 10000)
    assert.equal(dash.body.counts.lowStockProducts, 1)

    // 2. User list & role filter
    const users = await admin.api.get('/api/v1/admin/users?role=CUSTOMER&search=Cust').expect(200)
    assert.equal(users.body.items.length, 1)

    // 3. Suspend customer -> revokes sessions & logs audit
    await admin.api.patch(`/api/v1/admin/users/${customer.user._id}/status`).send({ accountStatus: ACCOUNT_STATUS.SUSPENDED }).expect(200)
    await customer.api.get('/api/v1/auth/me').expect(403)

    // Admin cannot promote self to SUPER_ADMIN
    await admin.api.patch(`/api/v1/admin/users/${admin.user._id}/role`).send({ role: ROLES.SUPER_ADMIN }).expect(403)
    // Super Admin CAN promote another user
    const promoted = await superAdmin.api.patch(`/api/v1/admin/users/${customer.user._id}/role`).send({ role: ROLES.ADMIN }).expect(200)
    assert.equal(promoted.body.user.role, ROLES.ADMIN)

    // 4 & 5. Seller approval & restriction
    await pendingSeller.api.get('/api/v1/seller/access-check').expect(403)
    const sellers = await admin.api.get('/api/v1/admin/sellers').expect(200)
    assert.equal(sellers.body.items.length, 2)
    const appr = await admin.api.patch(`/api/v1/admin/sellers/${pendingSeller.user._id}/status`).send({ action: 'APPROVE' }).expect(200)
    assert.equal(appr.body.seller.accountStatus, ACCOUNT_STATUS.ACTIVE)
    await pendingSeller.api.get('/api/v1/seller/access-check').expect(200)
  })

  it('6 & 7. Banner creation, scheduling, active public listing, and delete', async () => {
    const active = await admin.api.post('/api/v1/admin/banners').send({
      title: 'Live Hero',
      image: '/assets/images/home/hero-farmer.webp',
      placement: 'HERO',
      startDate: new Date(Date.now() - 86400000),
      endDate: new Date(Date.now() + 86400000),
      displayOrder: 1,
    }).expect(201)

    await admin.api.post('/api/v1/admin/banners').send({
      title: 'Future Hero',
      image: '/assets/images/home/promo-travel.webp',
      placement: 'HERO',
      startDate: new Date(Date.now() + 5 * 86400000),
      endDate: new Date(Date.now() + 10 * 86400000),
    }).expect(201)

    // Public active endpoint returns ONLY the currently scheduled banner
    const pub = await request(app).get('/api/v1/banners/active?placement=HERO').expect(200)
    assert.equal(pub.body.items.length, 1)
    assert.equal(pub.body.items[0].title, 'Live Hero')

    await admin.api.del(`/api/v1/admin/banners/${active.body.banner.id}`).expect(200)
  })

  it('8, 9 & 10. Commission precedence, overlap block, settlement balance, and duplicate payout prevention', async () => {
    // Category rule 8%
    await admin.api.post('/api/v1/admin/commissions').send({
      category: category.id,
      commissionType: COMMISSION_TYPES.PERCENTAGE,
      commissionValue: 8,
    }).expect(201)

    // Duplicate overlapping active rule for same scope rejected
    await admin.api.post('/api/v1/admin/commissions').send({
      category: category.id,
      commissionType: COMMISSION_TYPES.PERCENTAGE,
      commissionValue: 10,
    }).expect(409)

    // Seller rule 6% overrides Category rule 8% (effective prior to order creation)
    await admin.api.post('/api/v1/admin/commissions').send({
      seller: seller.user._id,
      commissionType: COMMISSION_TYPES.PERCENTAGE,
      commissionValue: 6,
      effectiveFrom: new Date(Date.now() - 86400000),
    }).expect(201)

    const calc = await admin.api.post('/api/v1/admin/commissions/calculate').send({
      sellerId: seller.user._id,
      categoryId: category.id,
      productId: product.id,
      amount: 10000,
    }).expect(200)
    assert.equal(calc.body.source, 'SELLER')
    assert.equal(calc.body.commissionAmount, 600)

    // 9. Payable balance = 10,000 - 600 = 9,400
    const bal = await admin.api.get(`/api/v1/admin/payouts/seller/${seller.user._id}/balance`).expect(200)
    assert.equal(bal.body.grossAmount, 10000)
    assert.equal(bal.body.commissionAmount, 600)
    assert.equal(bal.body.netPayable, 9400)

    // Create demo payout
    const payRes = await admin.api.post('/api/v1/admin/payouts').send({
      sellerId: seller.user._id,
      idempotencyKey: 'payout-key-1',
    }).expect(201)
    assert.equal(payRes.body.payout.isDemoPayout, true)
    assert.equal(payRes.body.payout.netPayable, 9400)

    // 10. Duplicate payout with same idempotencyKey returns replay (200)
    const replay = await admin.api.post('/api/v1/admin/payouts').send({
      sellerId: seller.user._id,
      idempotencyKey: 'payout-key-1',
    }).expect(200)
    assert.equal(replay.body.idempotentReplay, true)

    // Creating a NEW payout without key fails (no unsettled orders left)
    await admin.api.post('/api/v1/admin/payouts').send({ sellerId: seller.user._id }).expect(409)

    // Payout status transitions
    const pid = payRes.body.payout.id
    await admin.api.patch(`/api/v1/admin/payouts/${pid}/status`).send({ status: PAYOUT_STATUS.APPROVED }).expect(200)
    await admin.api.patch(`/api/v1/admin/payouts/${pid}/status`).send({ status: PAYOUT_STATUS.COMPLETED }).expect(200)
  })

  it('11, 12 & 13. Platform settings validation, real analytics aggregations, and sanitized audit logs', async () => {
    const s1 = await admin.api.get('/api/v1/admin/settings').expect(200)
    assert.equal(s1.body.settings.general.websiteName, 'ShopEZ')

    await admin.api.patch('/api/v1/admin/settings').send({
      seller: { defaultCommissionPercent: 150 },
    }).expect(400)

    const s2 = await admin.api.patch('/api/v1/admin/settings').send({
      commerce: { freeDeliveryThreshold: 599 },
      returns: { returnWindowDays: 10 },
    }).expect(200)
    assert.equal(s2.body.settings.commerce.freeDeliveryThreshold, 599)

    // 12. Analytics endpoints return real DB aggregations
    const sales = await admin.api.get('/api/v1/admin/analytics/sales').expect(200)
    assert.equal(sales.body.summary.grossSales, 10000)
    const orders = await admin.api.get('/api/v1/admin/analytics/orders').expect(200)
    assert.equal(orders.body.completedOrders, 1)
    await admin.api.get('/api/v1/admin/analytics/products').expect(200)
    await admin.api.get('/api/v1/admin/analytics/sellers').expect(200)
    await admin.api.get('/api/v1/admin/analytics/inventory').expect(200)
    await admin.api.get('/api/v1/admin/analytics/deliveries').expect(200)
    await admin.api.get('/api/v1/admin/analytics/returns').expect(200)

    // 13. Audit logs recorded admin login & settings update with NO secrets leaked
    const logs = await admin.api.get('/api/v1/admin/audit-logs').expect(200)
    assert.ok(logs.body.items.some((l) => l.action === 'ADMIN_LOGIN'))
    assert.ok(logs.body.items.some((l) => l.action === 'PLATFORM_SETTINGS_UPDATED'))
    const serialized = JSON.stringify(logs.body.items)
    assert.equal(serialized.includes('Password123'), false)
  })
})
