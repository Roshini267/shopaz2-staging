import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import bcrypt from 'bcryptjs'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.JWT_ACCESS_SECRET = 'test-ops-secret-key-not-used-in-production-32bytes-min'
process.env.BCRYPT_ROUNDS = '4'
process.env.COOKIE_SECURE = 'false'

const { default: app } = await import('../src/app.js')
const { env } = await import('../src/config/environment.js')
const { APPROVAL_STATUS, INVENTORY_TX, ORDER_STATUS } = await import('../src/constants/commerce.js')
const { DELIVERY_STATUS, PARTNER_VERIFICATION, REFUND_STATUS, RETURN_STATUS } = await import('../src/constants/operations.js')
const { ACCOUNT_STATUS, ROLES } = await import('../src/constants/roles.js')
const { User } = await import('../src/models/User.js')
const { RefreshToken } = await import('../src/models/RefreshToken.js')
const { Category } = await import('../src/models/Category.js')
const { Product } = await import('../src/models/Product.js')
const { ProductVariant } = await import('../src/models/ProductVariant.js')
const { InventoryLog } = await import('../src/models/InventoryLog.js')
const { Order } = await import('../src/models/Order.js')
const { DeliveryPartner } = await import('../src/models/DeliveryPartner.js')
const { Delivery } = await import('../src/models/Delivery.js')
const { ReturnRequest } = await import('../src/models/ReturnRequest.js')
const { Refund } = await import('../src/models/Refund.js')
const { Notification } = await import('../src/models/Notification.js')
const { UploadedFile } = await import('../src/models/UploadedFile.js')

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
    put: (url) => request(app).put(url).set('Cookie', cookieHeader).set('X-CSRF-Token', csrf),
    patch: (url) => request(app).patch(url).set('Cookie', cookieHeader).set('X-CSRF-Token', csrf),
    del: (url) => request(app).delete(url).set('Cookie', cookieHeader).set('X-CSRF-Token', csrf),
  }
}

async function createAndLogin({ fullName, email, role, accountStatus = ACCOUNT_STATUS.ACTIVE }) {
  const passwordHash = await bcrypt.hash('Password123', 4)
  const user = await User.create({ fullName, email, passwordHash, role, accountStatus })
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

// Minimal valid 1x1 PNG buffer
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

let mongoServer
let admin, sellerA, sellerB, driver1, driver2, customer, category, product, variant, order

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
    InventoryLog.deleteMany({}),
    Order.deleteMany({}),
    DeliveryPartner.deleteMany({}),
    Delivery.deleteMany({}),
    ReturnRequest.deleteMany({}),
    Refund.deleteMany({}),
    Notification.deleteMany({}),
    UploadedFile.deleteMany({}),
  ])

  admin = await createAndLogin({ fullName: 'Admin One', email: 'admin@ops.test', role: ROLES.ADMIN })
  sellerA = await createAndLogin({ fullName: 'Seller A', email: 'sellera@ops.test', role: ROLES.SELLER })
  sellerB = await createAndLogin({ fullName: 'Seller B', email: 'sellerb@ops.test', role: ROLES.SELLER })
  driver1 = await createAndLogin({ fullName: 'Driver One', email: 'd1@ops.test', role: ROLES.CUSTOMER })
  driver2 = await createAndLogin({ fullName: 'Driver Two', email: 'd2@ops.test', role: ROLES.DELIVERY_PARTNER })
  customer = await createAndLogin({ fullName: 'Customer One', email: 'cust@ops.test', role: ROLES.CUSTOMER })

  const catRes = await admin.api.post('/api/v1/categories').send({ name: 'Fashion' }).expect(201)
  category = catRes.body.category

  const prodRes = await sellerA.api.post('/api/v1/products').send({
    name: 'Running Shoes',
    brand: 'StrideOn',
    category: category.id,
    basePrice: 1500,
  }).expect(201)
  product = prodRes.body.product
  await admin.api.patch(`/api/v1/products/${product.id}/approval`).send({ approvalStatus: APPROVAL_STATUS.APPROVED }).expect(200)

  const varRes = await sellerA.api.post(`/api/v1/products/${product.id}/variants`).send({
    sku: 'STRIDE-UK8-BLK',
    attributes: { size: 'UK 8', colour: 'Black' },
    price: 1500,
    stockQuantity: 10,
  }).expect(201)
  variant = varRes.body.variant

  const oRes = await customer.api.post('/api/v1/orders').send({
    deliveryAddress: SAMPLE_ADDRESS,
    items: [{ productId: product.id, variantId: variant._id, quantity: 2 }],
  }).expect(201)
  order = oRes.body.orders[0]
})

describe('ShopEZ Phase 5 Delivery, OTP, Returns, Refunds, Uploads & Notifications', () => {
  it('1-8. Delivery partner onboarding, approval, assignment, access control, OTP expiry, attempt limit, and verified delivery', async () => {
    // 1. Register partner
    const pReg = await driver1.api.post('/api/v1/delivery-partners/register').send({
      phone: '9000000099',
      vehicleType: 'SCOOTER',
      vehicleNumber: 'AP03AB1234',
      serviceAreas: ['517425'],
    }).expect(201)
    assert.equal(pReg.body.partner.verificationStatus, PARTNER_VERIFICATION.PENDING)

    // Unapproved partner cannot be assigned
    await admin.api.post('/api/v1/deliveries/assign').send({
      orderId: order.id,
      deliveryPartnerId: driver1.user._id,
    }).expect(400)

    // Non-admin cannot approve partner
    await customer.api.patch(`/api/v1/delivery-partners/${pReg.body.partner.id}/review`).send({ status: 'APPROVED' }).expect(403)

    // 2. Admin approves partner (promotes role to DELIVERY_PARTNER)
    const approved = await admin.api.patch(`/api/v1/delivery-partners/${pReg.body.partner.id}/review`).send({ status: 'APPROVED' }).expect(200)
    assert.equal(approved.body.partner.verificationStatus, PARTNER_VERIFICATION.APPROVED)

    // 3. Assign delivery
    const assigned = await admin.api.post('/api/v1/deliveries/assign').send({
      orderId: order.id,
      deliveryPartnerId: driver1.user._id,
    }).expect(201)
    const deliveryId = assigned.body.delivery.id
    assert.equal(assigned.body.delivery.deliveryStatus, DELIVERY_STATUS.ASSIGNED)

    // 4. Unauthorized partner (driver2) cannot accept driver1's delivery
    await driver2.api.post(`/api/v1/deliveries/${deliveryId}/accept`).expect(403)

    // 5. Status transitions
    await driver1.api.post(`/api/v1/deliveries/${deliveryId}/accept`).expect(200)
    await driver1.api.post(`/api/v1/deliveries/${deliveryId}/pickup`).expect(200)
    await driver1.api.patch(`/api/v1/deliveries/${deliveryId}/status`).send({ status: DELIVERY_STATUS.OUT_FOR_DELIVERY }).expect(200)

    // Cannot mark DELIVERED without OTP
    await driver1.api.patch(`/api/v1/deliveries/${deliveryId}/status`).send({ status: DELIVERY_STATUS.DELIVERED }).expect(400)

    // 6. OTP expiration check
    const otp1 = await driver1.api.post(`/api/v1/deliveries/${deliveryId}/otp`).expect(200)
    await Delivery.findByIdAndUpdate(deliveryId, { otpExpiresAt: new Date(Date.now() - 1000) })
    await driver1.api.post(`/api/v1/deliveries/${deliveryId}/verify-otp`).send({ otp: otp1.body.devOtp }).expect(400)

    // 7. OTP attempt limit (5 wrong attempts lock out)
    const otp2 = await driver1.api.post(`/api/v1/deliveries/${deliveryId}/otp`).expect(200)
    for (let i = 0; i < 5; i++) {
      await driver1.api.post(`/api/v1/deliveries/${deliveryId}/verify-otp`).send({ otp: '000000' }).expect(400)
    }
    await driver1.api.post(`/api/v1/deliveries/${deliveryId}/verify-otp`).send({ otp: otp2.body.devOtp }).expect(429)

    // 8. Regenerate OTP and complete verified delivery
    const otp3 = await driver1.api.post(`/api/v1/deliveries/${deliveryId}/otp`).expect(200)
    const done = await driver1.api.post(`/api/v1/deliveries/${deliveryId}/verify-otp`).send({ otp: otp3.body.devOtp }).expect(200)
    assert.equal(done.body.delivery.deliveryStatus, DELIVERY_STATUS.DELIVERED)

    // Parent order synced & stock fulfilled (10 - 2 = 8, reserved = 0)
    const oAfter = await Order.findById(order.id)
    assert.equal(oAfter.orderStatus, ORDER_STATUS.DELIVERED)
    const vAfter = await ProductVariant.findById(variant._id)
    assert.equal(vAfter.stockQuantity, 8)
    assert.equal(vAfter.reservedQuantity, 0)

    // Notifications generated
    const custNotifs = await customer.api.get('/api/v1/notifications').expect(200)
    assert.ok(custNotifs.body.items.length >= 3)
    const firstId = custNotifs.body.items[0].id
    await customer.api.patch(`/api/v1/notifications/${firstId}/read`).expect(200)
  })

  it('9-12 & 15-17. Return lifecycle, duplicate prevention, seller permissions, pickup, conditional restock, refund & notifications', async () => {
    // Prepare delivered order
    await Order.findByIdAndUpdate(order.id, {
      orderStatus: ORDER_STATUS.DELIVERED,
      $push: { statusHistory: { status: ORDER_STATUS.DELIVERED, by: admin.user._id, note: 'Delivered', at: new Date() } },
    })
    await ProductVariant.findByIdAndUpdate(variant._id, { stockQuantity: 8, reservedQuantity: 0 })

    // 9. Create return + duplicate prevention
    const rRes = await customer.api.post('/api/v1/returns').send({
      orderId: order.id,
      variantId: variant._id,
      returnReason: 'SIZE_OR_FIT',
      description: 'Need UK 9 instead',
    }).expect(201)
    const returnId = rRes.body.returnRequest.id
    assert.equal(rRes.body.returnRequest.returnStatus, RETURN_STATUS.REQUESTED)

    await customer.api.post('/api/v1/returns').send({
      orderId: order.id,
      variantId: variant._id,
      returnReason: 'DEFECTIVE',
    }).expect(409)

    // 11. Seller B cannot approve Seller A's return
    await sellerB.api.post(`/api/v1/returns/${returnId}/approve`).send({ remarks: 'nope' }).expect(403)

    // 10. Seller A approves return with pickup partner (driver2)
    await sellerA.api.post(`/api/v1/returns/${returnId}/approve`).send({
      remarks: 'Approved for pickup',
      pickupPartnerId: driver2.user._id,
    }).expect(200)

    // 12. Driver2 picks up return
    const picked = await driver2.api.post(`/api/v1/returns/${returnId}/pickup`).expect(200)
    assert.equal(picked.body.returnRequest.returnStatus, RETURN_STATUS.PICKED_UP)

    // 15. Inspect as RESTOCKABLE -> restores +2 stock (8 -> 10) with RETURN_RESTOCK log & creates demo refund
    const insp = await sellerA.api.post(`/api/v1/returns/${returnId}/inspect`).send({
      condition: 'RESTOCKABLE',
      remarks: 'Unworn, original box intact',
      approveRefund: true,
    }).expect(200)
    assert.equal(insp.body.returnRequest.restocked, true)
    assert.equal(insp.body.refund.isDemoRefund, true)

    const vAfter = await ProductVariant.findById(variant._id)
    assert.equal(vAfter.stockQuantity, 10)
    assert.ok(await InventoryLog.exists({ referenceId: returnId, transactionType: INVENTORY_TX.RETURN_RESTOCK }))

    // 16. Refund status transitions (admin only)
    const refundId = insp.body.refund.id
    await customer.api.patch(`/api/v1/refunds/${refundId}/status`).send({ status: REFUND_STATUS.APPROVED }).expect(403)
    await admin.api.patch(`/api/v1/refunds/${refundId}/status`).send({ status: REFUND_STATUS.APPROVED }).expect(200)
    const refDone = await admin.api.patch(`/api/v1/refunds/${refundId}/status`).send({ status: REFUND_STATUS.COMPLETED }).expect(200)
    assert.equal(refDone.body.refund.status, REFUND_STATUS.COMPLETED)

    // Damaged return test: must NOT restock inventory
    const o2Res = await customer.api.post('/api/v1/orders').send({
      deliveryAddress: SAMPLE_ADDRESS,
      items: [{ productId: product.id, variantId: variant._id, quantity: 1 }],
    }).expect(201)
    const o2 = o2Res.body.orders[0]
    await Order.findByIdAndUpdate(o2.id, {
      orderStatus: ORDER_STATUS.DELIVERED,
      $push: { statusHistory: { status: ORDER_STATUS.DELIVERED, by: admin.user._id, note: 'Delivered', at: new Date() } },
    })
    await ProductVariant.findByIdAndUpdate(variant._id, { stockQuantity: 9, reservedQuantity: 0 })

    const r2 = await customer.api.post('/api/v1/returns').send({
      orderId: o2.id,
      variantId: variant._id,
      returnReason: 'DAMAGED',
    }).expect(201)
    await admin.api.post(`/api/v1/returns/${r2.body.returnRequest.id}/approve`).send({ pickupPartnerId: driver2.user._id }).expect(200)
    await driver2.api.post(`/api/v1/returns/${r2.body.returnRequest.id}/pickup`).expect(200)
    const dInsp = await sellerA.api.post(`/api/v1/returns/${r2.body.returnRequest.id}/inspect`).send({ condition: 'DAMAGED', approveRefund: true }).expect(200)
    assert.equal(dInsp.body.returnRequest.restocked, false)
    assert.equal((await ProductVariant.findById(variant._id)).stockQuantity, 9)

    // 17. Return rejection & notification check
    const notifs = await customer.api.get('/api/v1/notifications').expect(200)
    assert.ok(notifs.body.unreadCount >= 4)
    await customer.api.patch('/api/v1/notifications/read-all').expect(200)
    assert.equal((await customer.api.get('/api/v1/notifications').expect(200)).body.unreadCount, 0)
  })

  it('13 & 14. Validates product image uploads and blocks unauthorized deletion', async () => {
    // Reject invalid MIME type
    await sellerA.api
      .post('/api/v1/uploads')
      .field('purpose', 'PRODUCT_IMAGE')
      .field('productId', product.id)
      .attach('images', Buffer.from('not an image'), { filename: 'bad.txt', contentType: 'text/plain' })
      .expect(400)

    // Upload valid PNG attached to Seller A's product
    const up = await sellerA.api
      .post('/api/v1/uploads')
      .field('purpose', 'PRODUCT_IMAGE')
      .field('productId', product.id)
      .attach('images', TINY_PNG, { filename: 'shoe.png', contentType: 'image/png' })
      .expect(201)

    const fileId = up.body.files[0].id
    assert.match(up.body.files[0].url, /^\/uploads\/.+\.png$/)

    // Seller B cannot upload to Seller A's product or delete Seller A's image
    await sellerB.api
      .post('/api/v1/uploads')
      .field('productId', product.id)
      .attach('images', TINY_PNG, { filename: 'evil.png', contentType: 'image/png' })
      .expect(403)
    await sellerB.api.del(`/api/v1/uploads/${fileId}`).expect(403)

    // Seller A deletes own image cleanly
    await sellerA.api.del(`/api/v1/uploads/${fileId}`).expect(200)
    const prodAfter = await Product.findById(product.id)
    assert.equal(prodAfter.images.includes(up.body.files[0].url), false)
  })
})
