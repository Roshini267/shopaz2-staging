import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import bcrypt from 'bcryptjs'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.JWT_ACCESS_SECRET = 'test-rbac-secret-key-not-used-in-production-32bytes'
process.env.BCRYPT_ROUNDS = '4'
process.env.COOKIE_SECURE = 'false'

const { default: app } = await import('../src/app.js')
const { env } = await import('../src/config/environment.js')
const { APPROVAL_STATUS } = await import('../src/constants/commerce.js')
const { ACCOUNT_STATUS, ROLES } = await import('../src/constants/roles.js')
const { Category } = await import('../src/models/Category.js')
const { Delivery } = await import('../src/models/Delivery.js')
const { DeliveryPartner } = await import('../src/models/DeliveryPartner.js')
const { InventoryLog } = await import('../src/models/InventoryLog.js')
const { Order } = await import('../src/models/Order.js')
const { Product } = await import('../src/models/Product.js')
const { ProductVariant } = await import('../src/models/ProductVariant.js')
const { RefreshToken } = await import('../src/models/RefreshToken.js')
const { User } = await import('../src/models/User.js')

const SAMPLE_ADDRESS = {
  name: 'RBAC Customer',
  phone: '9876543210',
  line: '10 Main Street',
  city: 'Kuppam',
  state: 'AP',
  pincode: '517425',
}

function makeClient(cookieMap = {}) {
  const cookies = { ...cookieMap }
  const header = () =>
    Object.entries(cookies)
      .filter(([, v]) => Boolean(v))
      .map(([k, v]) => `${k}=${v}`)
      .join('; ')
  const apply = (req) => {
    const ch = header()
    if (ch) req.set('Cookie', ch)
    if (cookies[env.cookie.csrfName]) req.set('X-CSRF-Token', cookies[env.cookie.csrfName])
    return req
  }
  return {
    get: (url) => apply(request(app).get(url)),
    post: (url) => apply(request(app).post(url)),
    patch: (url) => apply(request(app).patch(url)),
    delete: (url) => apply(request(app).delete(url)),
  }
}

async function createAndLogin({ fullName, email, role, accountStatus = ACCOUNT_STATUS.ACTIVE }) {
  const user = await User.create({
    fullName,
    email,
    passwordHash: await bcrypt.hash('Password123', 4),
    role,
    accountStatus,
  })
  const loginRes = await request(app)
    .post('/api/v1/auth/login')
    .send({ identifier: email, password: 'Password123' })
    .expect(200)
  const cookies = {}
  for (const line of loginRes.headers['set-cookie'] || []) {
    const [pair] = line.split(';')
    const eq = pair.indexOf('=')
    if (eq > 0) cookies[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim()
  }
  return { user, api: makeClient(cookies) }
}

let mongoServer
let customerA, customerB, farmerA, farmerB, sellerA, sellerB, driverA, driverB, pendingDriver, admin, superAdmin
let category, sellerProduct, sellerVariant, farmerProduct, farmerVariant, sellerOrder, assignedDelivery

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
    Delivery.deleteMany({}),
    DeliveryPartner.deleteMany({}),
  ])

  ;[
    customerA, customerB, farmerA, farmerB, sellerA, sellerB,
    driverA, driverB, pendingDriver, admin, superAdmin,
  ] = await Promise.all([
    createAndLogin({ fullName: 'Customer A', email: 'ca@rbac.test', role: ROLES.CUSTOMER }),
    createAndLogin({ fullName: 'Customer B', email: 'cb@rbac.test', role: ROLES.CUSTOMER }),
    createAndLogin({ fullName: 'Farmer A', email: 'fa@rbac.test', role: ROLES.FARMER }),
    createAndLogin({ fullName: 'Farmer B', email: 'fb@rbac.test', role: ROLES.FARMER }),
    createAndLogin({ fullName: 'Seller A', email: 'sa@rbac.test', role: ROLES.SELLER }),
    createAndLogin({ fullName: 'Seller B', email: 'sb@rbac.test', role: ROLES.SELLER }),
    createAndLogin({ fullName: 'Driver A', email: 'da@rbac.test', role: ROLES.DELIVERY_PARTNER }),
    createAndLogin({ fullName: 'Driver B', email: 'db@rbac.test', role: ROLES.DELIVERY_PARTNER }),
    createAndLogin({ fullName: 'Pending Driver', email: 'dp@rbac.test', role: ROLES.DELIVERY_PARTNER, accountStatus: ACCOUNT_STATUS.PENDING_VERIFICATION }),
    createAndLogin({ fullName: 'Admin User', email: 'admin@rbac.test', role: ROLES.ADMIN }),
    createAndLogin({ fullName: 'Super Admin', email: 'super@rbac.test', role: ROLES.SUPER_ADMIN }),
  ])

  category = (await admin.api.post('/api/v1/categories').send({ name: 'RBAC Cat', slug: 'rbac-cat' }).expect(201)).body.category

  sellerProduct = (await sellerA.api.post('/api/v1/products').send({ name: 'Seller A Item', category: category.id, basePrice: 500 }).expect(201)).body.product
  await admin.api.patch(`/api/v1/products/${sellerProduct.id}/approval`).send({ approvalStatus: APPROVAL_STATUS.APPROVED }).expect(200)
  sellerVariant = (await sellerA.api.post(`/api/v1/products/${sellerProduct.id}/variants`).send({ sku: 'RBAC-SA-1', price: 500, stockQuantity: 10 }).expect(201)).body.variant

  farmerProduct = (await farmerA.api.post('/api/v1/products').send({ name: 'Farmer A Tomatoes', kind: 'produce', category: category.id, basePrice: 40 }).expect(201)).body.product
  await admin.api.patch(`/api/v1/products/${farmerProduct.id}/approval`).send({ approvalStatus: APPROVAL_STATUS.APPROVED }).expect(200)
  farmerVariant = (await farmerA.api.post(`/api/v1/products/${farmerProduct.id}/variants`).send({ sku: 'RBAC-FA-1', price: 40, stockQuantity: 50 }).expect(201)).body.variant

  sellerOrder = (await customerA.api.post('/api/v1/orders').send({
    deliveryAddress: SAMPLE_ADDRESS,
    items: [{ productId: sellerProduct.id, variantId: sellerVariant.id, quantity: 1 }],
  }).expect(201)).body.orders[0]

  await DeliveryPartner.create({
    user: driverA.user._id,
    fullName: 'Driver A',
    phone: '9876543219',
    vehicleType: 'MOTORCYCLE',
    verificationStatus: 'APPROVED',
    availabilityStatus: 'AVAILABLE',
    isActive: true,
  })
  assignedDelivery = (await admin.api.post('/api/v1/deliveries/assign').send({
    orderId: sellerOrder.id,
    deliveryPartnerId: driverA.user._id.toString(),
  }).expect(201)).body.delivery
})

describe('Phase 12.2 Role-Based Access Control (RBAC)', () => {
  it('Unauthenticated requests receive 401 across all protected routes', async () => {
    const protectedGets = [
      '/api/v1/auth/me',
      `/api/v1/users/${customerA.user._id}/profile`,
      '/api/v1/cart',
      '/api/v1/wishlist',
      '/api/v1/orders',
      '/api/v1/deliveries',
      '/api/v1/inventory/overview',
      '/api/v1/seller/access-check',
      '/api/v1/farmer/access-check',
      '/api/v1/delivery/access-check',
      '/api/v1/admin/access-check',
      '/api/v1/admin/dashboard',
      '/api/v1/admin/users',
    ]
    for (const url of protectedGets) {
      await request(app).get(url).expect(401)
    }
    await request(app).patch(`/api/v1/users/${customerA.user._id}`).send({ fullName: 'Anon' }).expect(401)
  })

  it('CUSTOMER: allowed own resources; blocked from other users, partner, seller, farmer, and admin APIs', async () => {
    await customerA.api.get(`/api/v1/users/${customerA.user._id}/profile`).expect(200)
    await customerA.api.patch(`/api/v1/users/${customerA.user._id}`).send({ city: 'Chittoor' }).expect(200)
    await customerA.api.get('/api/v1/cart').expect(200)
    await customerA.api.get('/api/v1/wishlist').expect(200)
    await customerA.api.get(`/api/v1/orders/${sellerOrder.id}`).expect(200)

    // Cannot escalate own role or status through profile update
    await customerA.api.patch(`/api/v1/users/${customerA.user._id}`).send({ role: 'ADMIN' }).expect(403)
    await customerA.api.patch(`/api/v1/users/${customerA.user._id}`).send({ accountStatus: 'ACTIVE' }).expect(403)

    // Cannot read or modify another customer's profile or order
    await customerB.api.get(`/api/v1/users/${customerA.user._id}/profile`).expect(403)
    await customerB.api.patch(`/api/v1/users/${customerA.user._id}`).send({ city: 'Hacked' }).expect(403)
    await customerB.api.get(`/api/v1/orders/${sellerOrder.id}`).expect(403)

    // Cannot access partner or admin APIs
    await customerA.api.get('/api/v1/farmer/access-check').expect(403)
    await customerA.api.get('/api/v1/seller/access-check').expect(403)
    await customerA.api.get('/api/v1/delivery/access-check').expect(403)
    await customerA.api.get('/api/v1/admin/access-check').expect(403)
    await customerA.api.get('/api/v1/admin/dashboard').expect(403)
    await customerA.api.get('/api/v1/inventory/overview').expect(403)
  })

  it('FARMER: allowed own produce/inventory; blocked from seller, delivery, admin, and other farmer data', async () => {
    await farmerA.api.get('/api/v1/farmer/access-check').expect(200)
    await farmerA.api.patch(`/api/v1/products/${farmerProduct.id}`).send({ basePrice: 45 }).expect(200)
    await farmerA.api.post('/api/v1/inventory/adjust').send({ variantId: farmerVariant.id, delta: 5, reason: 'Fresh harvest' }).expect(200)

    // Cross-farmer ownership blocked
    await farmerB.api.patch(`/api/v1/products/${farmerProduct.id}`).send({ basePrice: 1 }).expect(403)
    await farmerB.api.post('/api/v1/inventory/adjust').send({ variantId: farmerVariant.id, delta: -1, reason: 'Steal' }).expect(403)

    // Blocked from seller, delivery, and admin areas
    await farmerA.api.get('/api/v1/seller/access-check').expect(403)
    await farmerA.api.get('/api/v1/delivery/access-check').expect(403)
    await farmerA.api.get('/api/v1/admin/access-check').expect(403)
    await farmerA.api.get('/api/v1/admin/users').expect(403)
  })

  it('SELLER: allowed own products/inventory/orders; blocked from farmer, delivery, admin, and other seller data', async () => {
    await sellerA.api.get('/api/v1/seller/access-check').expect(200)
    await sellerA.api.patch(`/api/v1/products/${sellerProduct.id}`).send({ basePrice: 520 }).expect(200)
    await sellerA.api.post('/api/v1/inventory/adjust').send({ variantId: sellerVariant.id, delta: 2, reason: 'Restock' }).expect(200)
    await sellerA.api.get(`/api/v1/orders/${sellerOrder.id}`).expect(200)

    // Cross-seller ownership blocked
    await sellerB.api.patch(`/api/v1/products/${sellerProduct.id}`).send({ basePrice: 1 }).expect(403)
    await sellerB.api.delete(`/api/v1/products/${sellerProduct.id}`).expect(403)
    await sellerB.api.post('/api/v1/inventory/adjust').send({ variantId: sellerVariant.id, delta: -1, reason: 'Steal' }).expect(403)
    await sellerB.api.get(`/api/v1/orders/${sellerOrder.id}`).expect(403)

    // Blocked from farmer, delivery, and admin areas
    await sellerA.api.get('/api/v1/farmer/access-check').expect(403)
    await sellerA.api.get('/api/v1/delivery/access-check').expect(403)
    await sellerA.api.get('/api/v1/admin/access-check').expect(403)
    await sellerA.api.get('/api/v1/admin/dashboard').expect(403)
  })

  it('DELIVERY_PARTNER: assigned access allowed; unassigned, pending, seller, farmer, and admin blocked', async () => {
    await driverA.api.get('/api/v1/delivery/access-check').expect(200)
    const listA = await driverA.api.get('/api/v1/deliveries').expect(200)
    assert.equal(listA.body.items.length, 1)
    assert.equal(listA.body.items[0].id, assignedDelivery.id)
    await driverA.api.post(`/api/v1/deliveries/${assignedDelivery.id}/accept`).expect(200)

    // Driver B cannot see or mutate Driver A's delivery
    const listB = await driverB.api.get('/api/v1/deliveries').expect(200)
    assert.equal(listB.body.items.length, 0)
    await driverB.api.post(`/api/v1/deliveries/${assignedDelivery.id}/pickup`).expect(403)
    await driverB.api.patch(`/api/v1/deliveries/${assignedDelivery.id}/status`).send({ status: 'IN_TRANSIT' }).expect(403)

    // Pending (unverified) delivery partner blocked from operational delivery routes
    await pendingDriver.api.get('/api/v1/delivery/access-check').expect(403)
    await pendingDriver.api.post(`/api/v1/deliveries/${assignedDelivery.id}/accept`).expect(403)

    // Blocked from seller, farmer, and admin areas
    await driverA.api.get('/api/v1/seller/access-check').expect(403)
    await driverA.api.get('/api/v1/farmer/access-check').expect(403)
    await driverA.api.get('/api/v1/admin/dashboard').expect(403)
  })

  it('ADMIN and SUPER_ADMIN: target profile fetch, governance access, and role-change hierarchy', async () => {
    // Admin can fetch target user's real profile (not echoed req.user)
    const targetProf = await admin.api.get(`/api/v1/users/${customerA.user._id}/profile`).expect(200)
    assert.equal(targetProf.body.user.id, customerA.user._id.toString())
    assert.equal(targetProf.body.user.email, 'ca@rbac.test')
    assert.equal(targetProf.body.user.passwordHash, undefined)

    // Admin accesses admin resources
    await admin.api.get('/api/v1/admin/access-check').expect(200)
    await admin.api.get('/api/v1/admin/dashboard').expect(200)
    await admin.api.get('/api/v1/admin/users').expect(200)
    await admin.api.get('/api/v1/admin/audit-logs').expect(200)

    // Regular ADMIN cannot change user roles or escalate self; SUPER_ADMIN can change other users' roles
    await admin.api.patch(`/api/v1/admin/users/${customerA.user._id}/role`).send({ role: 'ADMIN' }).expect(403)
    await admin.api.patch(`/api/v1/admin/users/${admin.user._id}/role`).send({ role: 'SUPER_ADMIN' }).expect(403)
    await superAdmin.api.patch(`/api/v1/admin/users/${customerA.user._id}/role`).send({ role: 'SELLER' }).expect(200)
    await superAdmin.api.patch(`/api/v1/admin/users/${superAdmin.user._id}/role`).send({ role: 'CUSTOMER' }).expect(403)
  })
})
