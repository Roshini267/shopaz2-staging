import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.JWT_ACCESS_SECRET = 'test-only-secret-key-not-used-in-production-32bytes-min'
process.env.BCRYPT_ROUNDS = '4'
process.env.COOKIE_SECURE = 'false'

const { default: app } = await import('../src/app.js')
const { env } = await import('../src/config/environment.js')
const { ACCOUNT_STATUS, ROLES } = await import('../src/constants/roles.js')
const { User } = await import('../src/models/User.js')
const { RefreshToken } = await import('../src/models/RefreshToken.js')
const { PasswordResetToken } = await import('../src/models/PasswordResetToken.js')

function extractCookies(res) {
  const raw = res.headers['set-cookie'] || []
  const map = {}
  for (const line of raw) {
    const [pair] = line.split(';')
    const eq = pair.indexOf('=')
    if (eq > 0) {
      map[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim()
    }
  }
  return map
}

function cookieHeader(map) {
  return Object.entries(map)
    .filter(([, v]) => Boolean(v))
    .map(([k, v]) => `${k}=${v}`)
    .join('; ')
}

let mongoServer

before(async () => {
  mongoServer = await MongoMemoryServer.create({
    instance: { launchTimeout: 60000 },
  })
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
    PasswordResetToken.deleteMany({}),
  ])
})

describe('ShopEZ Phase 3 Auth & RBAC', () => {
  it('1. Registers a new CUSTOMER account with hashed password and httpOnly cookies', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Asha Customer',
        email: 'asha@example.com',
        phone: '9876543210',
        password: 'Password123',
      })
      .expect(201)

    assert.equal(res.body.user.email, 'asha@example.com')
    assert.equal(res.body.user.role, ROLES.CUSTOMER)
    assert.equal(res.body.user.accountStatus, ACCOUNT_STATUS.ACTIVE)
    assert.equal(res.body.user.passwordHash, undefined)
    assert.equal(res.body.refreshToken, undefined)

    const cookies = extractCookies(res)
    assert.ok(cookies[env.cookie.accessName], 'access cookie set')
    assert.ok(cookies[env.cookie.refreshName], 'refresh cookie set')
    assert.ok(cookies[env.cookie.csrfName], 'csrf cookie set')

    const rawSetCookie = (res.headers['set-cookie'] || []).join('\n')
    assert.match(rawSetCookie, /shopez_access=.*HttpOnly/i)
    assert.match(rawSetCookie, /shopez_refresh=.*HttpOnly/i)

    const dbUser = await User.findOne({ email: 'asha@example.com' }).select('+passwordHash')
    assert.ok(dbUser.passwordHash.startsWith('$2'), 'password stored as bcrypt hash')
    assert.notEqual(dbUser.passwordHash, 'Password123')
  })

  it('2. Rejects duplicate email or phone registration with 409', async () => {
    await request(app)
      .post('/api/v1/auth/register')
      .send({ fullName: 'First User', email: 'dup@example.com', phone: '9876543211', password: 'Password123' })
      .expect(201)

    await request(app)
      .post('/api/v1/auth/register')
      .send({ fullName: 'Dup Email', email: 'dup@example.com', phone: '9876543212', password: 'Password123' })
      .expect(409)

    await request(app)
      .post('/api/v1/auth/register')
      .send({ fullName: 'Dup Phone', email: 'other@example.com', phone: '9876543211', password: 'Password123' })
      .expect(409)
  })

  it('3. Logs in with valid email/password and returns current user', async () => {
    await request(app)
      .post('/api/v1/auth/register')
      .send({ fullName: 'Login User', email: 'login@example.com', password: 'Password123' })
      .expect(201)

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'login@example.com', password: 'Password123' })
      .expect(200)

    assert.equal(loginRes.body.user.email, 'login@example.com')
    assert.ok(loginRes.body.user.lastLoginAt)
    assert.equal(loginRes.body.user.passwordHash, undefined)
    assert.equal(loginRes.body.refreshToken, undefined)
  })

  it('4. Rejects invalid password with 401', async () => {
    await request(app)
      .post('/api/v1/auth/register')
      .send({ fullName: 'Bad Pass', email: 'bad@example.com', password: 'Password123' })
      .expect(201)

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'bad@example.com', password: 'WrongPassword1' })
      .expect(401)

    assert.equal(res.body.status, 'error')
  })

  it('5. Rejects missing credentials with 400', async () => {
    await request(app).post('/api/v1/auth/login').send({}).expect(400)
    await request(app).post('/api/v1/login').send({ identifier: 'a@b.com' }).expect(404)
    await request(app).post('/api/v1/auth/login').send({ identifier: 'a@b.com' }).expect(400)
    await request(app).post('/api/v1/auth/register').send({ fullName: 'No Contact', password: 'Password123' }).expect(400)
  })

  it('6. GET /api/v1/auth/me returns authenticated user and blocks unauthenticated calls', async () => {
    await request(app).get('/api/v1/auth/me').expect(401)

    const reg = await request(app)
      .post('/api/v1/auth/register')
      .send({ fullName: 'Me User', email: 'me@example.com', password: 'Password123' })
      .expect(201)
    const cookies = extractCookies(reg)

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', cookieHeader(cookies))
      .expect(200)

    assert.equal(meRes.body.user.email, 'me@example.com')
    assert.equal(meRes.body.user.passwordHash, undefined)
  })

  it('7 & 8. Enforces protected route access, role authorization, and ownership', async () => {
    const regA = await request(app)
      .post('/api/v1/auth/register')
      .send({ fullName: 'Cust A', email: 'custa@example.com', password: 'Password123' })
      .expect(201)
    const regB = await request(app)
      .post('/api/v1/auth/register')
      .send({ fullName: 'Cust B', email: 'custb@example.com', password: 'Password123' })
      .expect(201)
    const cookiesA = extractCookies(regA)

    // Own profile allowed, other customer profile forbidden
    await request(app)
      .get(`/api/v1/users/${regA.body.user.id}/profile`)
      .set('Cookie', cookieHeader(cookiesA))
      .expect(200)
    await request(app)
      .get(`/api/v1/users/${regB.body.user.id}/profile`)
      .set('Cookie', cookieHeader(cookiesA))
      .expect(403)

    // Customer cannot access seller, farmer, delivery, or admin routes
    await request(app).get('/api/v1/seller/access-check').set('Cookie', cookieHeader(cookiesA)).expect(403)
    await request(app).get('/api/v1/farmer/access-check').set('Cookie', cookieHeader(cookiesA)).expect(403)
    await request(app).get('/api/v1/delivery/access-check').set('Cookie', cookieHeader(cookiesA)).expect(403)
    await request(app).get('/api/v1/admin/access-check').set('Cookie', cookieHeader(cookiesA)).expect(403)

    // Admin created via DB (provisioning check) can access admin route and provision DELIVERY_PARTNER
    await User.create({
      fullName: 'Seed Admin',
      email: 'admin@example.com',
      passwordHash: await bcrypt.hash('AdminPass123', 4),
      role: ROLES.ADMIN,
      accountStatus: ACCOUNT_STATUS.ACTIVE,
    })
    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'admin@example.com', password: 'AdminPass123' })
      .expect(200)
    const adminCookies = extractCookies(adminLogin)

    await request(app).get('/api/v1/admin/access-check').set('Cookie', cookieHeader(adminCookies)).expect(200)

    // Admin cannot create another ADMIN without SUPER_ADMIN
    await request(app)
      .post('/api/v1/admin/users')
      .set('Cookie', cookieHeader(adminCookies))
      .set('X-CSRF-Token', adminCookies[env.cookie.csrfName])
      .send({ fullName: 'Escalated Admin', email: 'esc@example.com', password: 'Password123', role: 'ADMIN' })
      .expect(403)

    // Admin CAN provision DELIVERY_PARTNER
    const createdDelivery = await request(app)
      .post('/api/v1/admin/users')
      .set('Cookie', cookieHeader(adminCookies))
      .set('X-CSRF-Token', adminCookies[env.cookie.csrfName])
      .send({ fullName: 'Driver One', email: 'driver@example.com', password: 'Password123', role: 'DELIVERY_PARTNER' })
      .expect(201)
    assert.equal(createdDelivery.body.user.role, ROLES.DELIVERY_PARTNER)
  })

  it('9. Blocks self-registration as ADMIN, SUPER_ADMIN, or DELIVERY_PARTNER', async () => {
    for (const role of ['ADMIN', 'SUPER_ADMIN', 'DELIVERY_PARTNER', 'admin', 'superadmin']) {
      await request(app)
        .post('/api/v1/auth/register')
        .send({ fullName: 'Bad Role', email: `${role}@example.com`, password: 'Password123', role })
        .expect(403)
    }
  })

  it('10. Enforces CSRF on logout, revokes session family, and clears cookies', async () => {
    const reg = await request(app)
      .post('/api/v1/auth/register')
      .send({ fullName: 'Out User', email: 'out@example.com', password: 'Password123' })
      .expect(201)
    const cookies = extractCookies(reg)

    // Missing CSRF header rejected
    await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', cookieHeader(cookies))
      .expect(403)

    // Valid CSRF logs out and revokes token
    const outRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', cookieHeader(cookies))
      .set('X-CSRF-Token', cookies[env.cookie.csrfName])
      .expect(200)
    assert.equal(outRes.body.status, 'ok')

    const activeTokens = await RefreshToken.countDocuments({ userId: reg.body.user.id, revokedAt: null })
    assert.equal(activeTokens, 0)

    // Old refresh token no longer works
    await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookieHeader(cookies))
      .set('X-CSRF-Token', cookies[env.cookie.csrfName])
      .expect(401)
  })

  it('11. Rejects expired access token with 401 Access token expired', async () => {
    const reg = await request(app)
      .post('/api/v1/auth/register')
      .send({ fullName: 'Exp User', email: 'exp@example.com', password: 'Password123' })
      .expect(201)

    const expired = jwt.sign(
      { sub: reg.body.user.id, role: ROLES.CUSTOMER, fid: 'fam-1' },
      env.auth.jwtAccessSecret,
      { expiresIn: -10 },
    )
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', `${env.cookie.accessName}=${expired}`)
      .expect(401)

    assert.match(res.body.message, /expired/i)
  })

  it('12. Rotates refresh tokens and revokes entire family on replay attack', async () => {
    const reg = await request(app)
      .post('/api/v1/auth/register')
      .send({ fullName: 'Rot User', email: 'rot@example.com', password: 'Password123' })
      .expect(201)
    const cookies1 = extractCookies(reg)

    const ref1 = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookieHeader(cookies1))
      .set('X-CSRF-Token', cookies1[env.cookie.csrfName])
      .expect(200)
    const cookies2 = extractCookies(ref1)
    assert.notEqual(cookies2[env.cookie.refreshName], cookies1[env.cookie.refreshName], 'refresh token rotated')

    // Replaying OLD refresh token triggers reuse detection & revokes the NEW token too
    await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookieHeader(cookies1))
      .set('X-CSRF-Token', cookies1[env.cookie.csrfName])
      .expect(401)

    const active = await RefreshToken.countDocuments({ userId: reg.body.user.id, revokedAt: null })
    assert.equal(active, 0, 'entire token family revoked after reuse attack')
  })

  it('13. Password reset token validates, resets password, and revokes old sessions', async () => {
    const reg = await request(app)
      .post('/api/v1/auth/register')
      .send({ fullName: 'Reset User', email: 'reset@example.com', password: 'OldPassword1' })
      .expect(201)
    const oldCookies = extractCookies(reg)

    const forgot = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ identifier: 'reset@example.com' })
      .expect(200)
    assert.ok(forgot.body.devResetToken, 'dev reset token exposed in test mode only')

    // Invalid token rejected
    await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: 'bad-token', password: 'NewPassword2' })
      .expect(400)

    // Valid token resets password and revokes active sessions
    await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: forgot.body.devResetToken, password: 'NewPassword2' })
      .expect(200)

    // Token reuse rejected
    await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: forgot.body.devResetToken, password: 'NewPassword3' })
      .expect(400)

    // Old refresh token revoked
    await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookieHeader(oldCookies))
      .set('X-CSRF-Token', oldCookies[env.cookie.csrfName])
      .expect(401)

    // Old password fails, new password succeeds
    await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'reset@example.com', password: 'OldPassword1' })
      .expect(401)
    await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'reset@example.com', password: 'NewPassword2' })
      .expect(200)
  })

  it('14. New SELLER starts PENDING_VERIFICATION and is blocked from active seller routes', async () => {
    const sellerReg = await request(app)
      .post('/api/v1/auth/register')
      .send({ fullName: 'New Seller', email: 'seller@example.com', password: 'Password123', role: 'SELLER', business: 'Test Shop' })
      .expect(201)

    assert.equal(sellerReg.body.user.role, ROLES.SELLER)
    assert.equal(sellerReg.body.user.accountStatus, ACCOUNT_STATUS.PENDING_VERIFICATION)

    const cookies = extractCookies(sellerReg)
    // Can view own /auth/me to check pending status
    await request(app).get('/api/v1/auth/me').set('Cookie', cookieHeader(cookies)).expect(200)
    // Blocked from active seller operational endpoint until verified
    const blocked = await request(app)
      .get('/api/v1/seller/access-check')
      .set('Cookie', cookieHeader(cookies))
      .expect(403)
    assert.match(blocked.body.message, /pending verification/i)

    // Once approved (ACTIVE), seller access succeeds immediately
    await User.findByIdAndUpdate(sellerReg.body.user.id, { accountStatus: ACCOUNT_STATUS.ACTIVE })
    await request(app)
      .get('/api/v1/seller/access-check')
      .set('Cookie', cookieHeader(cookies))
      .expect(200)

    // If suspended, login and /me are both blocked immediately
    await User.findByIdAndUpdate(sellerReg.body.user.id, { accountStatus: ACCOUNT_STATUS.SUSPENDED })
    await request(app).get('/api/v1/auth/me').set('Cookie', cookieHeader(cookies)).expect(403)
    await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'seller@example.com', password: 'Password123' })
      .expect(403)
  })

  it('15. Preserves FARMER and SUPER_ADMIN roles end-to-end', async () => {
    const farmerReg = await request(app)
      .post('/api/v1/auth/register')
      .send({ fullName: 'New Farmer', email: 'farmer@example.com', password: 'Password123', role: 'FARMER' })
      .expect(201)
    assert.equal(farmerReg.body.user.role, ROLES.FARMER)
    assert.equal(farmerReg.body.user.accountStatus, ACCOUNT_STATUS.PENDING_VERIFICATION)

    await User.create({
      fullName: 'Root Super',
      email: 'super@example.com',
      passwordHash: await bcrypt.hash('SuperPass123', 4),
      role: ROLES.SUPER_ADMIN,
      accountStatus: ACCOUNT_STATUS.ACTIVE,
    })
    const superLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'super@example.com', password: 'SuperPass123' })
      .expect(200)
    const superCookies = extractCookies(superLogin)

    const newAdmin = await request(app)
      .post('/api/v1/admin/users')
      .set('Cookie', cookieHeader(superCookies))
      .set('X-CSRF-Token', superCookies[env.cookie.csrfName])
      .send({ fullName: 'Sub Admin', email: 'subadmin@example.com', password: 'Password123', role: 'ADMIN' })
      .expect(201)
    assert.equal(newAdmin.body.user.role, ROLES.ADMIN)
  })

  it('16. Rejects invalid email, weak password, invalid phone, missing name, invalid JWT, and prevents account enumeration', async () => {
    // Validation matrix
    await request(app).post('/api/v1/auth/register').send({ fullName: 'A', email: 'ok@example.com', password: 'Password123' }).expect(400)
    await request(app).post('/api/v1/auth/register').send({ fullName: 'Valid Name', email: 'not-an-email', password: 'Password123' }).expect(400)
    await request(app).post('/api/v1/auth/register').send({ fullName: 'Valid Name', email: 'w1@example.com', password: 'short' }).expect(400)
    await request(app).post('/api/v1/auth/register').send({ fullName: 'Valid Name', email: 'w2@example.com', password: 'onlyletters' }).expect(400)
    await request(app).post('/api/v1/auth/register').send({ fullName: 'Valid Name', email: 'w3@example.com', password: '12345678' }).expect(400)
    await request(app).post('/api/v1/auth/register').send({ fullName: 'Valid Name', phone: '12345', password: 'Password123' }).expect(400)
    await request(app).post('/api/v1/auth/register').send({ email: 'noname@example.com', password: 'Password123' }).expect(400)

    // Tampered / invalid JWT signature rejected with 401
    const badJwt = jwt.sign({ sub: '000000000000000000000001', role: ROLES.CUSTOMER, fid: 'x' }, 'wrong-signing-secret')
    await request(app).get('/api/v1/auth/me').set('Cookie', `${env.cookie.accessName}=${badJwt}`).expect(401)
    await request(app).get('/api/v1/auth/me').set('Cookie', `${env.cookie.accessName}=not.a.jwt`).expect(401)

    // Generic identical error message for nonexistent account vs wrong password (no account enumeration)
    await request(app).post('/api/v1/auth/register').send({ fullName: 'Enum User', email: 'enum@example.com', password: 'Password123' }).expect(201)
    const missingRes = await request(app).post('/api/v1/auth/login').send({ identifier: 'nobody@example.com', password: 'Password123' }).expect(401)
    const wrongRes = await request(app).post('/api/v1/auth/login').send({ identifier: 'enum@example.com', password: 'WrongPassword1' }).expect(401)
    assert.equal(missingRes.body.message, wrongRes.body.message)
  })
})
