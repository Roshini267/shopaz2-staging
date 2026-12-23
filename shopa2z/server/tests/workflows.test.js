import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import bcrypt from 'bcryptjs'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.JWT_ACCESS_SECRET = 'test-workflows-secret-key-not-used-in-production-32b'
process.env.BCRYPT_ROUNDS = '4'
process.env.COOKIE_SECURE = 'false'

const { default: app } = await import('../src/app.js')
const { env } = await import('../src/config/environment.js')
const { APPROVAL_STATUS, ORDER_STATUS } = await import('../src/constants/commerce.js')
const { PAYOUT_STATUS } = await import('../src/constants/governance.js')
const { DELIVERY_STATUS, REFUND_STATUS } = await import('../src/constants/operations.js')
const { ACCOUNT_STATUS, ROLES } = await import('../src/constants/roles.js')
const { Category } = await import('../src/models/Category.js')
const { PlatformSettings } = await import('../src/models/PlatformSettings.js')
const { ProductVariant } = await import('../src/models/ProductVariant.js')
const { User } = await import('../src/models/User.js')
const { runSeed } = await import('../src/seeds/seed.js')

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
  }
}

async function createAndLogin(fullName, email, role, accountStatus = ACCOUNT_STATUS.ACTIVE) {
  const passwordHash = await bcrypt.hash('Password123', 4)
  const user = await User.create({ fullName, email, passwordHash, role, accountStatus })
  const res = await request(app).post('/api/v1/auth/login').send({ identifier: email, password: 'Password123' }).expect(200)
  return { user, api: authAgent(extractCookies(res)) }
}

let mongoServer

before(async () => {
  mongoServer = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } })
  await mongoose.connect(mongoServer.getUri())
})

after(async () => {
  await mongoose.disconnect()
  if (mongoServer) await mongoServer.stop()
})

beforeEach(async () => {
  await mongoose.connection.dropDatabase()
})

describe('ShopEZ Phase 7 End-to-End Workflows & Idempotent Seed', () => {
  it('Seed script is repeatable and creates zero duplicate categories or insecure users', async () => {
    const first = await runSeed()
    assert.equal(first.categoriesCreated, 14)
    assert.equal(first.settingsInitialized, true)
    assert.equal(first.devUsersSeeded, false)

    const second = await runSeed()
    assert.equal(second.categoriesCreated, 0)
    assert.equal(second.settingsInitialized, false)
    assert.equal(await Category.countDocuments(), 14)
    assert.equal(await PlatformSettings.countDocuments(), 1)
    assert.equal(await User.countDocuments(), 0)
  })

  it('Executes complete Workflows A -> F end-to-end across Customer, Seller, Delivery, and Admin', async () => {
    await runSeed()
    const electronics = await Category.findOne({ slug: 'electronics' })

    const admin = await createAndLogin('Admin Root', 'admin@wf.test', ROLES.ADMIN)
    const seller = await createAndLogin('Priya Seller', 'seller@wf.test', ROLES.SELLER, ACCOUNT_STATUS.PENDING_VERIFICATION)
    const customer = await createAndLogin('Asha Cust', 'cust@wf.test', ROLES.CUSTOMER)
    const driver = await createAndLogin('Imran Driver', 'driver@wf.test', ROLES.CUSTOMER)

    // Workflow F1: Admin approves seller & configures commission
    await admin.api.patch(`/api/v1/admin/sellers/${seller.user._id}/status`).send({ action: 'APPROVE' }).expect(200)
    await admin.api.post('/api/v1/admin/commissions').send({
      seller: seller.user._id,
      commissionType: 'PERCENTAGE',
      commissionValue: 10,
      effectiveFrom: new Date(Date.now() - 86400000),
    }).expect(201)

    // Workflow D: Seller creates product + variant + stock; Admin approves
    const prodRes = await seller.api.post('/api/v1/products').send({
      name: 'Studio Headphones',
      brand: 'SoundPeak',
      category: electronics._id,
      basePrice: 2000,
    }).expect(201)
    const product = prodRes.body.product

    const varRes = await seller.api.post(`/api/v1/products/${product.id}/variants`).send({
      sku: 'SP-HP-BLK',
      attributes: { colour: 'Black' },
      price: 2000,
      stockQuantity: 5,
    }).expect(201)
    const variant = varRes.body.variant

    await admin.api.patch(`/api/v1/products/${product.id}/approval`).send({ approvalStatus: APPROVAL_STATUS.APPROVED }).expect(200)

    // Workflow A: Customer browses, adds to cart, updates qty, places order (demo payment)
    const catalog = await request(app).get('/api/v1/products?search=Studio').expect(200)
    assert.equal(catalog.body.items.length, 1)

    await customer.api.post('/api/v1/cart/items').send({ productId: product.id, variantId: variant._id, quantity: 1 }).expect(200)
    await customer.api.patch(`/api/v1/cart/items/${variant._id}`).send({ quantity: 2 }).expect(200)

    const orderRes = await customer.api.post('/api/v1/orders').send({
      deliveryAddress: { name: 'Asha', phone: '9876543210', line: '1 Main St', city: 'Kuppam', state: 'AP', pincode: '517425' },
      paymentMethod: 'DEMO_UPI',
    }).expect(201)
    const order = orderRes.body.orders[0]
    assert.equal(order.totalAmount, 4000)

    // Workflow B: Seller processes, packs & ships order
    await seller.api.patch(`/api/v1/orders/${order.id}/status`).send({ status: ORDER_STATUS.CONFIRMED }).expect(200)
    await seller.api.patch(`/api/v1/orders/${order.id}/status`).send({ status: ORDER_STATUS.PROCESSING }).expect(200)
    await seller.api.patch(`/api/v1/orders/${order.id}/status`).send({ status: ORDER_STATUS.PACKED }).expect(200)
    await seller.api.patch(`/api/v1/orders/${order.id}/status`).send({ status: ORDER_STATUS.SHIPPED }).expect(200)

    // Workflow C: Delivery partner onboard, approve, assign, accept, pickup, OTP verify -> DELIVERED
    const dpReg = await driver.api.post('/api/v1/delivery-partners/register').send({ phone: '9000000004', vehicleType: 'MOTORCYCLE' }).expect(201)
    await admin.api.patch(`/api/v1/delivery-partners/${dpReg.body.partner.id}/review`).send({ status: 'APPROVED' }).expect(200)

    const assign = await admin.api.post('/api/v1/deliveries/assign').send({ orderId: order.id, deliveryPartnerId: driver.user._id }).expect(201)
    const delId = assign.body.delivery.id
    await driver.api.post(`/api/v1/deliveries/${delId}/accept`).expect(200)
    await driver.api.post(`/api/v1/deliveries/${delId}/pickup`).expect(200)
    await driver.api.patch(`/api/v1/deliveries/${delId}/status`).send({ status: DELIVERY_STATUS.OUT_FOR_DELIVERY }).expect(200)
    const otp = await driver.api.post(`/api/v1/deliveries/${delId}/otp`).expect(200)
    await driver.api.post(`/api/v1/deliveries/${delId}/verify-otp`).send({ otp: otp.body.devOtp }).expect(200)

    assert.equal((await ProductVariant.findById(variant._id)).stockQuantity, 3)

    // Workflow F2: Admin reviews dashboard & creates demo payout (10% commission on 4000 = 400 -> net 3600)
    const dash = await admin.api.get('/api/v1/admin/dashboard').expect(200)
    assert.equal(dash.body.counts.completedOrders, 1)
    assert.equal(dash.body.counts.totalSales, 4000)

    const payout = await admin.api.post('/api/v1/admin/payouts').send({ sellerId: seller.user._id }).expect(201)
    assert.equal(payout.body.payout.netPayable, 3600)
    assert.equal(payout.body.payout.payoutStatus, PAYOUT_STATUS?.PENDING ?? 'PENDING')

    // Workflow E: Customer returns, seller approves, driver picks up, seller inspects RESTOCKABLE -> stock 3 -> 5, refund completes
    const ret = await customer.api.post('/api/v1/returns').send({
      orderId: order.id,
      variantId: variant._id,
      returnReason: 'QUALITY_ISSUE',
    }).expect(201)
    await seller.api.post(`/api/v1/returns/${ret.body.returnRequest.id}/approve`).send({ pickupPartnerId: driver.user._id }).expect(200)
    await driver.api.post(`/api/v1/returns/${ret.body.returnRequest.id}/pickup`).expect(200)
    const insp = await seller.api.post(`/api/v1/returns/${ret.body.returnRequest.id}/inspect`).send({ condition: 'RESTOCKABLE', approveRefund: true }).expect(200)
    assert.equal((await ProductVariant.findById(variant._id)).stockQuantity, 5)
    await admin.api.patch(`/api/v1/refunds/${insp.body.refund.id}/status`).send({ status: REFUND_STATUS.APPROVED }).expect(200)
    await admin.api.patch(`/api/v1/refunds/${insp.body.refund.id}/status`).send({ status: REFUND_STATUS.COMPLETED }).expect(200)
  })
})
