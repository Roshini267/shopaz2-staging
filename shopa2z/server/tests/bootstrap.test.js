import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.JWT_ACCESS_SECRET = 'test-bootstrap-secret-key-not-used-in-production-32b'
process.env.BCRYPT_ROUNDS = '4'
process.env.COOKIE_SECURE = 'false'

const { default: app } = await import('../src/app.js')
const { env } = await import('../src/config/environment.js')
const { ROLES } = await import('../src/constants/roles.js')
const { AuditLog } = await import('../src/models/AuditLog.js')
const { User } = await import('../src/models/User.js')
const { bootstrapSuperAdmin } = await import('../src/seeds/bootstrapAdmin.js')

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

describe('ShopEZ Phase 8 Secure SUPER_ADMIN Bootstrap', () => {
  it('Creates one SUPER_ADMIN, hashes password, logs sanitized audit, blocks repeat bootstrap, and authenticates', async () => {
    const admin = await bootstrapSuperAdmin({
      fullName: 'Root Owner',
      email: 'owner@shopez.test',
      password: 'StrongPassword99',
    })
    assert.equal(admin.role, ROLES.SUPER_ADMIN)
    assert.equal(admin.passwordHash, undefined)

    const stored = await User.findById(admin.id).select('+passwordHash')
    assert.ok(stored.passwordHash.startsWith('$2'))

    // Second bootstrap MUST fail
    await assert.rejects(
      () => bootstrapSuperAdmin({ fullName: 'Attacker', email: 'evil@shopez.test', password: 'StrongPassword99' }),
      /already exists/i,
    )

    // Audit log written with zero password leak
    const logs = await AuditLog.find({ action: 'SUPER_ADMIN_BOOTSTRAPPED' })
    assert.equal(logs.length, 1)
    assert.equal(JSON.stringify(logs).includes('StrongPassword99'), false)

    // Authenticate and hit admin dashboard
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'owner@shopez.test', password: 'StrongPassword99' })
      .expect(200)
    assert.equal(login.body.user.role, ROLES.SUPER_ADMIN)

    const cookie = (login.headers['set-cookie'] || []).map((c) => c.split(';')[0]).join('; ')
    assert.ok(cookie.includes(env.cookie.accessName))
    await request(app).get('/api/v1/admin/dashboard').set('Cookie', cookie).expect(200)
  })
})
