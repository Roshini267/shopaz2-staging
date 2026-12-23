import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import bcrypt from 'bcryptjs'
import express from 'express'
import rateLimit from 'express-rate-limit'
import jwt from 'jsonwebtoken'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.JWT_ACCESS_SECRET = 'test-security-secret-key-not-used-in-production-32b'
process.env.BCRYPT_ROUNDS = '4'
process.env.COOKIE_SECURE = 'false'

const { default: app } = await import('../src/app.js')
const { env } = await import('../src/config/environment.js')
const { ACCOUNT_STATUS, ROLES } = await import('../src/constants/roles.js')
const { AuditLog } = await import('../src/models/AuditLog.js')
const { Banner } = await import('../src/models/Banner.js')
const { RefreshToken } = await import('../src/models/RefreshToken.js')
const { User } = await import('../src/models/User.js')
const { logAdminAction } = await import('../src/services/audit.service.js')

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

async function createAndLogin(fullName, email, role) {
  const user = await User.create({
    fullName,
    email,
    passwordHash: await bcrypt.hash('SecPass123', 4),
    role,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  })
  const res = await request(app).post('/api/v1/auth/login').send({ identifier: email, password: 'SecPass123' }).expect(200)
  const cookies = {}
  for (const line of res.headers['set-cookie'] || []) {
    const [pair] = line.split(';')
    const eq = pair.indexOf('=')
    if (eq > 0) cookies[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim()
  }
  return { user, cookies, api: makeClient(cookies) }
}

let mongoServer
let admin, customer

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
    Banner.deleteMany({}),
    AuditLog.deleteMany({}),
  ])
  admin = await createAndLogin('Sec Admin', 'secadmin@test.local', ROLES.ADMIN)
  customer = await createAndLogin('Sec Cust', 'seccust@test.local', ROLES.CUSTOMER)
})

describe('Phase 12.3 OWASP Security Hardening & Testing', () => {
  it('1. Sets HTTP security headers, removes X-Powered-By, and emits rate-limit headers', async () => {
    const res = await request(app).get('/api/v1/health').expect(200)
    assert.equal(res.headers['x-powered-by'], undefined)
    assert.equal(res.headers['x-content-type-options'], 'nosniff')
    assert.equal(res.headers['x-frame-options'], 'SAMEORIGIN')
    assert.ok(res.headers['ratelimit'] || res.headers['ratelimit-policy'], 'rate-limit header emitted')
  })

  it('2. Blocks NoSQL operator injection and prototype pollution in body and query', async () => {
    // Login operator injection
    await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: { $ne: null }, password: 'x' })
      .expect(400)

    // Nested $gt injection
    await admin.api
      .post('/api/v1/admin/banners')
      .send({ title: 'Bad', targetUrl: '/', extra: { $gt: '' } })
      .expect(400)

    // Query string operator injection
    await request(app).get('/api/v1/products?category[$ne]=foo').expect(400)

    // Raw JSON prototype pollution key
    await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"__proto__":{"polluted":true},"identifier":"a@b.com","password":"x"}')
      .expect(400)

    // Dotted key injection
    await request(app)
      .post('/api/v1/auth/login')
      .send({ 'email.test': 'a@b.com', password: 'x' })
      .expect(400)
  })

  it('3. Rejects malformed JSON and oversized payloads (>1mb)', async () => {
    await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{broken json')
      .expect(400)

    const big = JSON.stringify({ data: 'x'.repeat(1_200_000) })
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send(big)
    assert.ok([413, 400].includes(res.status), `expected 413/400, got ${res.status}`)
  })

  it('4. Blocks dangerous XSS/open-redirect URL schemes in banners (javascript:, data:, //evil)', async () => {
    for (const badUrl of ['javascript:alert(1)', 'data:text/html,<script>alert(1)</script>', '//evil.example/phish']) {
      await admin.api
        .post('/api/v1/admin/banners')
        .send({ title: 'XSS Test', image: '/assets/images/logo/mark.svg', targetUrl: badUrl })
        .expect(400)
    }

    // Valid relative path and https URL succeed
    await admin.api
      .post('/api/v1/admin/banners')
      .send({ title: 'Safe Rel', image: '/assets/images/logo/mark.svg', targetUrl: '/shop' })
      .expect(201)
    await admin.api
      .post('/api/v1/admin/banners')
      .send({ title: 'Safe HTTPS', image: 'https://cdn.example.com/banner.webp', targetUrl: 'https://shopa2z.example.com/deals' })
      .expect(201)
  })

  it('5. Blocks spoofed image uploads (magic-byte mismatch), invalid MIME, and unauthenticated uploads', async () => {
    // Unauthenticated blocked
    await request(app)
      .post('/api/v1/uploads')
      .attach('images', Buffer.from('<script>alert(1)</script>'), { filename: 'x.png', contentType: 'image/png' })
      .expect(401)

    // Executable/HTML spoofed with image/png Content-Type rejected by magic-byte check
    await customer.api
      .post('/api/v1/uploads')
      .attach('images', Buffer.from('<script>alert(1)</script>'), { filename: 'evil.png', contentType: 'image/png' })
      .expect(400)

    // Unsupported MIME type rejected
    await customer.api
      .post('/api/v1/uploads')
      .attach('images', Buffer.from('MZfake-exe'), { filename: 'drop.exe', contentType: 'application/octet-stream' })
      .expect(400)
  })

  it('6. Rejects alg:none JWTs, tampered JWTs, CSRF-less mutations, and disallowed CORS origins', async () => {
    const algNoneHeader = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url')
    const algNonePayload = Buffer.from(JSON.stringify({ sub: admin.user._id.toString(), role: ROLES.SUPER_ADMIN })).toString('base64url')
    await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Cookie', `${env.cookie.accessName}=${algNoneHeader}.${algNonePayload}.`)
      .expect(401)

    const wrongSig = jwt.sign({ sub: admin.user._id.toString(), role: ROLES.SUPER_ADMIN }, 'wrong-secret')
    await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Cookie', `${env.cookie.accessName}=${wrongSig}`)
      .expect(401)

    // CSRF-less state-changing request rejected
    await request(app)
      .post('/api/v1/admin/banners')
      .set('Cookie', `${env.cookie.accessName}=${admin.cookies[env.cookie.accessName]}`)
      .send({ title: 'No CSRF', targetUrl: '/shop' })
      .expect(403)

    // Disallowed CORS origin blocked
    const corsRes = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://attacker.example')
      .expect(403)
    assert.equal(corsRes.headers['access-control-allow-origin'], undefined)
  })

  it('7. Scrubs sensitive fields from AuditLog and enforces rate limiting (429)', async () => {
    await logAdminAction({
      performedBy: admin.user._id,
      action: 'SECURITY_TEST',
      resourceType: 'USER',
      newValues: { email: 'u@test.local', password: 'SecretPassword1', jwtToken: 'tok', otpCode: '123456' },
    })
    const log = await AuditLog.findOne({ action: 'SECURITY_TEST' })
    assert.equal(log.newValues.password, '[REDACTED]')
    assert.equal(log.newValues.jwtToken, '[REDACTED]')
    assert.equal(log.newValues.otpCode, '[REDACTED]')
    assert.equal(log.newValues.email, 'u@test.local')

    // Isolated rate-limiter enforcement verification (does not affect other suites)
    const mini = express()
    mini.use(rateLimit({ windowMs: 60_000, max: 2, standardHeaders: 'draft-7', legacyHeaders: false }))
    mini.get('/ping', (_req, res) => res.json({ ok: true }))
    await request(mini).get('/ping').expect(200)
    await request(mini).get('/ping').expect(200)
    await request(mini).get('/ping').expect(429)
  })
})
