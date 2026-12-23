import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import bcrypt from 'bcryptjs'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.JWT_ACCESS_SECRET = 'test-commerce-secret-key-not-used-in-production-32bytes'
process.env.BCRYPT_ROUNDS = '4'
process.env.COOKIE_SECURE = 'false'

const { default: app } = await import('../src/app.js')
const { env } = await import('../src/config/environment.js')
const { APPROVAL_STATUS, INVENTORY_TX, ORDER_STATUS, PAYMENT_STATUS } = await import('../src/constants/commerce.js')
const { ACCOUNT_STATUS, ROLES } = await import('../src/constants/roles.js')
const { User } = await import('../src/models/User.js')
const { RefreshToken } = await import('../src/models/RefreshToken.js')
const { Category } = await import('../src/models/Category.js')
const { Product } = await import('../src/models/Product.js')
const { ProductVariant } = await import('../src/models/ProductVariant.js')
const { InventoryLog } = await import('../src/models/InventoryLog.js')
const { Cart } = await import('../src/models/Cart.js')
const { Wishlist } = await import('../src/models/Wishlist.js')
const { Order } = await import('../src/models/Order.js')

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

let mongoServer
let admin, sellerA, sellerB, delivery, customer, category, product, variant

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
    Cart.deleteMany({}),
    Wishlist.deleteMany({}),
    Order.deleteMany({}),
  ])

  admin = await createAndLogin({ fullName: 'Admin One', email: 'admin@shop.test', role: ROLES.ADMIN })
  sellerA = await createAndLogin({ fullName: 'Seller A', email: 'sellera@shop.test', role: ROLES.SELLER })
  sellerB = await createAndLogin({ fullName: 'Seller B', email: 'sellerb@shop.test', role: ROLES.SELLER })
  delivery = await createAndLogin({ fullName: 'Driver One', email: 'driver@shop.test', role: ROLES.DELIVERY_PARTNER })
  customer = await createAndLogin({ fullName: 'Cust One', email: 'cust@shop.test', role: ROLES.CUSTOMER })

  const catRes = await admin.api.post('/api/v1/categories').send({ name: 'Electronics', description: 'Gadgets' }).expect(201)
  category = catRes.body.category

  const prodRes = await sellerA.api.post('/api/v1/products').send({
    name: 'Nova 5G Phone',
    brand: 'Nova',
    category: category.id,
    description: 'Fast 5G smartphone',
    basePrice: 15000,
    discountPrice: 12999,
    images: ['/img/phone.webp'],
  }).expect(201)
  product = prodRes.body.product

  // Approve product
  await admin.api.patch(`/api/v1/products/${product.id}/approval`).send({ approvalStatus: APPROVAL_STATUS.APPROVED }).expect(200)

  const varRes = await sellerA.api.post(`/api/v1/products/${product.id}/variants`).send({
    sku: 'NOVA-5G-128-BLK',
    attributes: { storage: '128 GB', colour: 'Black' },
    price: 15000,
    discountPrice: 12999,
    stockQuantity: 10,
    reorderPoint: 4,
  }).expect(201)
  variant = varRes.body.variant
})

describe('ShopEZ Phase 4 Commerce & Inventory Engine', () => {
  it('1 & 2. Creates parent/child categories and blocks duplicate slugs', async () => {
    const child = await admin.api.post('/api/v1/categories').send({
      name: 'Smartphones',
      parentCategory: category.id,
      displayOrder: 1,
    }).expect(201)
    assert.equal(child.body.category.slug, 'smartphones')
    assert.equal(child.body.category.parentCategory, category.id)

    await admin.api.post('/api/v1/categories').send({ name: 'Electronics', slug: 'electronics' }).expect(409)

    const bySlug = await request(app).get('/api/v1/categories/slug/smartphones').expect(200)
    assert.equal(bySlug.body.category.name, 'Smartphones')

    const list = await request(app).get('/api/v1/categories?search=smart&page=1&limit=10').expect(200)
    assert.equal(list.body.items.length, 1)
  })

  it('3, 4 & 5. Product creation defaults to PENDING, supports search/filter/sort, and enforces seller ownership', async () => {
    const pending = await sellerA.api.post('/api/v1/products').send({
      name: 'Pending Earbuds',
      brand: 'SoundPeak',
      category: category.id,
      basePrice: 1999,
    }).expect(201)
    assert.equal(pending.body.product.approvalStatus, APPROVAL_STATUS.PENDING)

    // Public listing excludes PENDING product
    const pub = await request(app).get('/api/v1/products?sort=price_asc').expect(200)
    assert.equal(pub.body.items.length, 1)
    assert.equal(pub.body.items[0].name, 'Nova 5G Phone')

    // Seller B cannot edit Seller A's product
    await sellerB.api.patch(`/api/v1/products/${product.id}`).send({ name: 'Hacked' }).expect(403)
    // Seller A cannot self-approve own product
    await sellerA.api.patch(`/api/v1/products/${pending.body.product.id}`).send({ approvalStatus: APPROVAL_STATUS.APPROVED }).expect(403)
    // Seller A can update own product
    const upd = await sellerA.api.patch(`/api/v1/products/${product.id}`).send({ brand: 'NovaPro' }).expect(200)
    assert.equal(upd.body.product.brand, 'NovaPro')
  })

  it('6 & 7. Supports multiple variants per product and enforces unique SKU', async () => {
    const v2 = await sellerA.api.post(`/api/v1/products/${product.id}/variants`).send({
      sku: 'NOVA-5G-256-BLU',
      attributes: { storage: '256 GB', colour: 'Blue' },
      price: 18000,
      stockQuantity: 3,
      reorderPoint: 5,
    }).expect(201)
    assert.equal(v2.body.variant.availableStock, 3)

    // Duplicate SKU rejected
    await sellerA.api.post(`/api/v1/products/${product.id}/variants`).send({
      sku: 'nova-5g-128-blk',
      price: 15000,
      stockQuantity: 5,
    }).expect(409)

    // Direct stockQuantity overwrite via variant PATCH blocked (must use inventory endpoints)
    await sellerA.api.patch(`/api/v1/products/${product.id}/variants/${v2.body.variant._id}`).send({ stockQuantity: 999 }).expect(400)
  })

  it('8, 9, 10 & 11. Inventory stock-in, adjustment, non-negative guard, low-stock alerts, logs & report', async () => {
    // Stock in (+5 -> 15)
    const addRes = await sellerA.api.post('/api/v1/inventory/stock-in').send({
      variantId: variant._id,
      quantity: 5,
      reason: 'Supplier batch #1',
    }).expect(200)
    assert.equal(addRes.body.variant.stockQuantity, 15)

    // Reduction (-12 -> 3, now <= reorderPoint 4 -> LOW_STOCK!)
    const adjRes = await sellerA.api.post('/api/v1/inventory/adjust').send({
      variantId: variant._id,
      delta: -12,
      reason: 'Damaged warehouse unit write-off',
    }).expect(200)
    assert.equal(adjRes.body.variant.stockQuantity, 3)
    assert.equal(adjRes.body.variant.stockState, 'LOW_STOCK')

    // Reject reduction below zero
    await sellerA.api.post('/api/v1/inventory/adjust').send({
      variantId: variant._id,
      delta: -5,
      reason: 'Too much',
    }).expect(409)

    // Low-stock endpoint finds it
    const low = await sellerA.api.get('/api/v1/inventory/low-stock').expect(200)
    assert.equal(low.body.items.length, 1)
    assert.equal(low.body.items[0].sku, 'NOVA-5G-128-BLK')

    // Inventory logs recorded initial PURCHASE + stock-in PURCHASE + MANUAL_ADJUSTMENT
    const logs = await sellerA.api.get(`/api/v1/inventory/logs?variant=${variant._id}`).expect(200)
    assert.equal(logs.body.items.length, 3)
    const report = await sellerA.api.get('/api/v1/inventory/report').expect(200)
    assert.ok(report.body.byTransactionType.some((r) => r.transactionType === INVENTORY_TX.PURCHASE))
    assert.ok(report.body.byTransactionType.some((r) => r.transactionType === INVENTORY_TX.MANUAL_ADJUSTMENT))

    // Seller B cannot touch Seller A's inventory
    await sellerB.api.post('/api/v1/inventory/stock-in').send({ variantId: variant._id, quantity: 5 }).expect(403)
  })

  it('12 & 13. Cart validates live stock/price and Wishlist deduplicates per user', async () => {
    // Cart rejects qty > availableStock (10)
    await customer.api.post('/api/v1/cart/items').send({ productId: product.id, variantId: variant._id, quantity: 11 }).expect(409)

    // Add 2 units; server ignores fake client price
    const added = await customer.api.post('/api/v1/cart/items').send({
      productId: product.id,
      variantId: variant._id,
      quantity: 2,
      price: 1,
    }).expect(200)
    assert.equal(added.body.cart.items[0].unitPrice, 12999)
    assert.equal(added.body.cart.subtotal, 25998)
    assert.equal(added.body.cart.deliveryCharge, 0)

    const upd = await customer.api.patch(`/api/v1/cart/items/${variant._id}`).send({ quantity: 3 }).expect(200)
    assert.equal(upd.body.cart.subtotal, 38997)

    await customer.api.del(`/api/v1/cart/items/${variant._id}`).expect(200)
    const cleared = await customer.api.get('/api/v1/cart').expect(200)
    assert.equal(cleared.body.cart.items.length, 0)

    // Wishlist deduplication + check + remove
    await customer.api.post('/api/v1/wishlist/items').send({ productId: product.id }).expect(200)
    await customer.api.post('/api/v1/wishlist/items').send({ productId: product.id }).expect(200)
    const wl = await customer.api.get('/api/v1/wishlist').expect(200)
    assert.equal(wl.body.products.length, 1)

    const chk = await customer.api.get(`/api/v1/wishlist/check/${product.id}`).expect(200)
    assert.equal(chk.body.wishlisted, true)
    // Other user does NOT see customer's wishlist
    const otherChk = await sellerB.api.get(`/api/v1/wishlist/check/${product.id}`).expect(200)
    assert.equal(otherChk.body.wishlisted, false)

    await customer.api.del(`/api/v1/wishlist/items/${product.id}`).expect(200)
    const emptyWl = await customer.api.get('/api/v1/wishlist').expect(200)
    assert.equal(emptyWl.body.products.length, 0)
  })

  it('14, 15 & 17. Places order with server prices, reserves stock, rejects insufficient stock, and prevents duplicates via Idempotency-Key', async () => {
    await customer.api.post('/api/v1/cart/items').send({ productId: product.id, variantId: variant._id, quantity: 2 }).expect(200)

    const orderRes = await customer.api
      .post('/api/v1/orders')
      .set('Idempotency-Key', 'idem-abc-123')
      .send({ deliveryAddress: SAMPLE_ADDRESS, paymentMethod: 'DEMO_UPI', totalAmount: 1 })
      .expect(201)

    assert.equal(orderRes.body.orders.length, 1)
    const order = orderRes.body.orders[0]
    assert.equal(order.subtotal, 25998)
    assert.equal(order.totalAmount, 25998)
    assert.equal(order.paymentStatus, PAYMENT_STATUS.DEMO_PAID)
    assert.equal(order.isDemoPayment, true)
    assert.equal(order.orderStatus, ORDER_STATUS.PENDING)

    // Idempotent replay returns same order with 200 without reserving twice
    const replay = await customer.api
      .post('/api/v1/orders')
      .set('Idempotency-Key', 'idem-abc-123')
      .send({ deliveryAddress: SAMPLE_ADDRESS })
      .expect(200)
    assert.equal(replay.body.idempotentReplay, true)
    assert.equal(replay.body.orders[0].id, order.id)

    const vAfter = await ProductVariant.findById(variant._id)
    assert.equal(vAfter.reservedQuantity, 2)
    assert.equal(vAfter.availableStock, 8)

    // Requesting 9 more units (only 8 available) is rejected
    await customer.api.post('/api/v1/orders').send({
      deliveryAddress: SAMPLE_ADDRESS,
      items: [{ productId: product.id, variantId: variant._id, quantity: 9 }],
    }).expect(409)
  })

  it('16. Prevents overselling under concurrent order requests', async () => {
    // Set stock to exactly 3
    await sellerA.api.post('/api/v1/inventory/adjust').send({
      variantId: variant._id,
      delta: -7,
      reason: 'Prep concurrency test',
    }).expect(200)

    const attempts = await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        customer.api.post('/api/v1/orders').send({
          deliveryAddress: SAMPLE_ADDRESS,
          idempotencyKey: `conc-${i}`,
          items: [{ productId: product.id, variantId: variant._id, quantity: 1 }],
        }),
      ),
    )

    const successes = attempts.filter((r) => r.status === 201)
    const conflicts = attempts.filter((r) => r.status === 409)
    assert.equal(successes.length, 3, 'exactly 3 orders should succeed for 3 units')
    assert.equal(conflicts.length, 2, 'remaining 2 concurrent orders must fail cleanly with 409')

    const vAfter = await ProductVariant.findById(variant._id)
    assert.equal(vAfter.stockQuantity, 3)
    assert.equal(vAfter.reservedQuantity, 3)
    assert.equal(vAfter.availableStock, 0)
  })

  it('18 & 19. Enforces order state machine, restores stock on cancel, and deducts stock on delivery', async () => {
    const o1Res = await customer.api.post('/api/v1/orders').send({
      deliveryAddress: SAMPLE_ADDRESS,
      items: [{ productId: product.id, variantId: variant._id, quantity: 2 }],
    }).expect(201)
    const o1 = o1Res.body.orders[0]

    // Customer cannot jump status to SHIPPED
    await customer.api.patch(`/api/v1/orders/${o1.id}/status`).send({ status: ORDER_STATUS.SHIPPED }).expect(400)
    // Invalid jump PENDING -> DELIVERED rejected
    await admin.api.patch(`/api/v1/orders/${o1.id}/status`).send({ status: ORDER_STATUS.DELIVERED }).expect(400)

    // Customer cancels PENDING order -> stock restored + REFUNDED
    const cancelled = await customer.api.post(`/api/v1/orders/${o1.id}/cancel`).send({ reason: 'Changed mind' }).expect(200)
    assert.equal(cancelled.body.order.orderStatus, ORDER_STATUS.CANCELLED)
    assert.equal(cancelled.body.order.paymentStatus, PAYMENT_STATUS.REFUNDED)

    let v = await ProductVariant.findById(variant._id)
    assert.equal(v.reservedQuantity, 0)
    assert.equal(v.stockQuantity, 10)

    // Second order goes all the way through delivery fulfillment
    const o2Res = await customer.api.post('/api/v1/orders').send({
      deliveryAddress: SAMPLE_ADDRESS,
      items: [{ productId: product.id, variantId: variant._id, quantity: 3 }],
    }).expect(201)
    const o2 = o2Res.body.orders[0]
    await Order.findByIdAndUpdate(o2.id, { deliveryPartner: delivery.user._id })

    await sellerA.api.patch(`/api/v1/orders/${o2.id}/status`).send({ status: ORDER_STATUS.CONFIRMED }).expect(200)
    await sellerA.api.patch(`/api/v1/orders/${o2.id}/status`).send({ status: ORDER_STATUS.PROCESSING }).expect(200)
    await sellerA.api.patch(`/api/v1/orders/${o2.id}/status`).send({ status: ORDER_STATUS.PACKED }).expect(200)
    await sellerA.api.patch(`/api/v1/orders/${o2.id}/status`).send({ status: ORDER_STATUS.SHIPPED }).expect(200)
    await delivery.api.patch(`/api/v1/orders/${o2.id}/status`).send({ status: ORDER_STATUS.OUT_FOR_DELIVERY }).expect(200)
    await delivery.api.patch(`/api/v1/orders/${o2.id}/status`).send({ status: ORDER_STATUS.DELIVERED }).expect(200)

    v = await ProductVariant.findById(variant._id)
    assert.equal(v.stockQuantity, 7)
    assert.equal(v.reservedQuantity, 0)

    const pAfter = await Product.findById(product.id)
    assert.equal(pAfter.popularity, 3)

    const cancelLog = await InventoryLog.exists({ referenceId: o1.orderNumber, transactionType: INVENTORY_TX.ORDER_CANCELLED })
    const fulfillLog = await InventoryLog.exists({ referenceId: o2.orderNumber, transactionType: INVENTORY_TX.ORDER_FULFILLED })
    assert.ok(cancelLog)
    assert.ok(fulfillLog)
  })

  it('20. Rejects unauthorized access across commerce endpoints', async () => {
    await request(app).get('/api/v1/cart').expect(401)
    await request(app).get('/api/v1/wishlist').expect(401)
    await request(app).get('/api/v1/orders').expect(401)
    await request(app).get('/api/v1/inventory/overview').expect(401)
    await customer.api.get('/api/v1/inventory/overview').expect(403)
    await customer.api.post('/api/v1/categories').send({ name: 'Nope' }).expect(403)
    await customer.api.post('/api/v1/products').send({ name: 'Nope', category: category.id, basePrice: 10 }).expect(403)
  })
})
