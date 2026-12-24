import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import bcrypt from 'bcryptjs'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.JWT_ACCESS_SECRET = 'test-shopez-rebuild-secret-key-32bytes-minimum'
process.env.BCRYPT_ROUNDS = '4'
process.env.COOKIE_SECURE = 'false'

const { default: app } = await import('../src/app.js')
const { env } = await import('../src/config/environment.js')
const { APPROVAL_STATUS } = await import('../src/constants/commerce.js')
const { ACCOUNT_STATUS, ROLES } = await import('../src/constants/roles.js')
const { Category } = await import('../src/models/Category.js')
const { CommunityPurchase } = await import('../src/models/CommunityPurchase.js')
const { Complaint } = await import('../src/models/Complaint.js')
const { Coupon } = await import('../src/models/Coupon.js')
const { Product } = await import('../src/models/Product.js')
const { RefreshToken } = await import('../src/models/RefreshToken.js')
const { Review } = await import('../src/models/Review.js')
const { RewardTransaction } = await import('../src/models/RewardTransaction.js')
const { User } = await import('../src/models/User.js')

function makeClient(cookieMap = {}) {
  const cookies = { ...cookieMap }
  const apply = (req) => {
    const ch = Object.entries(cookies).filter(([, v]) => Boolean(v)).map(([k, v]) => `${k}=${v}`).join('; ')
    if (ch) req.set('Cookie', ch)
    if (cookies[env.cookie.csrfName]) req.set('X-CSRF-Token', cookies[env.cookie.csrfName])
    return req
  }
  return {
    get: (u) => apply(request(app).get(u)),
    post: (u) => apply(request(app).post(u)),
    patch: (u) => apply(request(app).patch(u)),
    delete: (u) => apply(request(app).delete(u)),
  }
}

async function createAndLogin(fullName, email, role) {
  const user = await User.create({
    fullName,
    email,
    passwordHash: await bcrypt.hash('Password123', 4),
    role,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  })
  const res = await request(app).post('/api/v1/auth/login').send({ identifier: email, password: 'Password123' }).expect(200)
  const cookies = {}
  for (const line of res.headers['set-cookie'] || []) {
    const [pair] = line.split(';')
    const eq = pair.indexOf('=')
    if (eq > 0) cookies[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim()
  }
  return { user, api: makeClient(cookies) }
}

let mongoServer, admin, customerA, customerB, seller, product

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
    Review.deleteMany({}),
    Coupon.deleteMany({}),
    Complaint.deleteMany({}),
    CommunityPurchase.deleteMany({}),
    RewardTransaction.deleteMany({}),
  ])
  admin = await createAndLogin('Admin User', 'admin@shopez.test', ROLES.ADMIN)
  customerA = await createAndLogin('Cust A', 'a@shopez.test', ROLES.CUSTOMER)
  customerB = await createAndLogin('Cust B', 'b@shopez.test', ROLES.CUSTOMER)
  seller = await createAndLogin('Seller User', 'seller@shopez.test', ROLES.SELLER)
  const cat = await Category.create({ name: 'Electronics', slug: 'electronics', isActive: true })
  product = await Product.create({
    name: 'ShopEZ Headphones',
    slug: 'shopez-headphones',
    description: 'Studio headphones',
    brand: 'ShopEZ Audio',
    category: cat._id,
    seller: seller.user._id,
    basePrice: 2000,
    discountPrice: 1500,
    isActive: true,
    approvalStatus: APPROVAL_STATUS.APPROVED,
  })
})

describe('ShopEZ Rebuild — Reviews, Coupons, Complaints, Community & Rewards', () => {
  it('1. Reviews: create, aggregate rating, block foreign delete, delete own', async () => {
    await request(app).post(`/api/v1/products/${product._id}/reviews`).send({ rating: 5, comment: 'No auth' }).expect(401)
    const r1 = await customerA.api.post(`/api/v1/products/${product._id}/reviews`).send({ rating: 5, title: 'Great', comment: 'Crystal clear sound' }).expect(201)
    assert.equal(r1.body.summary.rating, 5)
    assert.equal(r1.body.summary.reviewsCount, 1)

    const r2 = await customerB.api.post(`/api/v1/products/${product._id}/reviews`).send({ rating: 3, comment: 'Good value' }).expect(201)
    assert.equal(r2.body.summary.rating, 4)
    assert.equal(r2.body.summary.reviewsCount, 2)

    const list = await request(app).get(`/api/v1/products/${product._id}/reviews`).expect(200)
    assert.equal(list.body.items.length, 2)

    await customerB.api.delete(`/api/v1/products/${product._id}/reviews/${r1.body.review.id}`).expect(403)
    const del = await customerA.api.delete(`/api/v1/products/${product._id}/reviews/${r1.body.review.id}`).expect(200)
    assert.equal(del.body.summary.rating, 3)
    assert.equal(del.body.summary.reviewsCount, 1)
  })

  it('2. Coupons: admin CRUD, customer RBAC block, server-side validation', async () => {
    await customerA.api.post('/api/v1/coupons').send({ code: 'HACK', type: 'FLAT', value: 500 }).expect(403)
    const c = await admin.api.post('/api/v1/coupons').send({ code: 'SAVE20', type: 'PERCENT', value: 20, minOrderAmount: 500, maxDiscount: 300 }).expect(201)
    assert.equal(c.body.coupon.code, 'SAVE20')

    await request(app).post('/api/v1/coupons/validate').send({ code: 'SAVE20', subtotal: 300 }).expect(400)
    const ok = await request(app).post('/api/v1/coupons/validate').send({ code: 'save20', subtotal: 2000 }).expect(200)
    assert.equal(ok.body.discount, 300) // capped at maxDiscount
    assert.equal(ok.body.finalSubtotal, 1700)

    await admin.api.delete(`/api/v1/coupons/${c.body.coupon.id}`).expect(200)
    await request(app).post('/api/v1/coupons/validate').send({ code: 'SAVE20', subtotal: 2000 }).expect(404)
  })

  it('3. Complaints: customer submit & view own, admin triage', async () => {
    const created = await customerA.api.post('/api/v1/complaints').send({
      category: 'ORDER',
      subject: 'Late delivery',
      message: 'My order has been delayed by two days.',
    }).expect(201)
    assert.equal(created.body.complaint.status, 'OPEN')

    await customerA.api.get('/api/v1/complaints').expect(403)
    const mine = await customerA.api.get('/api/v1/complaints/my').expect(200)
    assert.equal(mine.body.items.length, 1)

    const bMine = await customerB.api.get('/api/v1/complaints/my').expect(200)
    assert.equal(bMine.body.items.length, 0)

    const resolved = await admin.api.patch(`/api/v1/complaints/${created.body.complaint.id}`).send({ status: 'RESOLVED', adminRemarks: 'Issued apology credit.' }).expect(200)
    assert.equal(resolved.body.complaint.status, 'RESOLVED')
    assert.ok(resolved.body.complaint.resolvedAt)
  })

  it('4. Community buying: create, block duplicate join, auto-LOCK at target', async () => {
    const future = new Date(Date.now() + 86400000 * 3).toISOString()
    await customerA.api.post('/api/v1/community').send({ productId: product._id.toString(), groupPrice: 2000, targetParticipants: 2, expiresAt: future }).expect(400)
    const deal = await customerA.api.post('/api/v1/community').send({
      productId: product._id.toString(),
      title: 'Weekend Headphones Group Buy',
      groupPrice: 1200,
      targetParticipants: 2,
      expiresAt: future,
    }).expect(201)
    assert.equal(deal.body.deal.participantCount, 1)

    await customerA.api.post(`/api/v1/community/${deal.body.deal.id}/join`).send({ quantity: 1 }).expect(409)
    const joined = await customerB.api.post(`/api/v1/community/${deal.body.deal.id}/join`).send({ quantity: 1 }).expect(200)
    assert.equal(joined.body.deal.participantCount, 2)
    assert.equal(joined.body.deal.status, 'LOCKED')
  })

  it('5. Rewards: admin grant, server-computed balance, prevent over-redemption', async () => {
    await customerA.api.post('/api/v1/rewards/adjust').send({ userId: customerA.user._id.toString(), points: 500 }).expect(403)
    await admin.api.post('/api/v1/rewards/adjust').send({ userId: customerA.user._id.toString(), points: 250, description: 'Welcome bonus' }).expect(201)

    const me = await customerA.api.get('/api/v1/rewards/me').expect(200)
    assert.equal(me.body.balance, 250)

    await customerA.api.post('/api/v1/rewards/redeem').send({ points: 300 }).expect(400)
    const redeemed = await customerA.api.post('/api/v1/rewards/redeem').send({ points: 100, description: 'Coupon redemption' }).expect(200)
    assert.equal(redeemed.body.balance, 150)
  })
})
