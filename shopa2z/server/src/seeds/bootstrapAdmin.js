import path from 'node:path'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { connectDatabase, disconnectDatabase } from '../config/database.js'
import { env } from '../config/environment.js'
import { ACCOUNT_STATUS, ROLES } from '../constants/roles.js'
import { User } from '../models/User.js'
import { logAdminAction } from '../services/audit.service.js'
import { ApiError } from '../utils/ApiError.js'
import { validateEmail, validateFullName, validatePassword, validatePhone } from '../utils/validation.js'

/**
 * One-time secure SUPER_ADMIN bootstrap utility.
 * - Strictly refuses to run if ANY SUPER_ADMIN account already exists.
 * - Never hardcodes or logs passwords.
 * - Uses bcrypt with configured BCRYPT_ROUNDS.
 */
export async function bootstrapSuperAdmin({ fullName, email, phone, password }) {
  const existingSuper = await User.exists({ role: ROLES.SUPER_ADMIN })
  if (existingSuper) {
    throw new ApiError(409, 'Bootstrap blocked: a SUPER_ADMIN account already exists.')
  }

  const validName = validateFullName(fullName)
  const validEmail = validateEmail(email)
  if (!validEmail) throw new ApiError(400, 'A valid email address is required for SUPER_ADMIN')
  const validPhone = phone ? validatePhone(phone) : undefined
  const validPassword = validatePassword(password)

  if (await User.exists({ email: validEmail })) {
    throw new ApiError(409, 'An account with this email already exists.')
  }

  const passwordHash = await bcrypt.hash(validPassword, env.auth.bcryptRounds)
  const admin = await User.create({
    fullName: validName,
    email: validEmail,
    phone: validPhone,
    passwordHash,
    role: ROLES.SUPER_ADMIN,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
    isEmailVerified: true,
  })

  await logAdminAction({
    performedBy: admin._id,
    action: 'SUPER_ADMIN_BOOTSTRAPPED',
    resourceType: 'USER',
    resourceId: admin._id.toString(),
    newValues: { email: validEmail, role: ROLES.SUPER_ADMIN, accountStatus: ACCOUNT_STATUS.ACTIVE },
  })

  return admin.toPublicJSON()
}

function promptHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    const onData = (char) => {
      const s = String(char)
      if (s === '\n' || s === '\r' || s === '\u0004') {
        process.stdout.write('\n')
      } else {
        process.stdout.write('\r' + question + '*'.repeat(rl.line.length))
      }
    }
    process.stdin.on('data', onData)
    rl.question(question, (answer) => {
      process.stdin.removeListener('data', onData)
      rl.close()
      resolve(answer)
    })
  })
}

function promptLine(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
    rl.question(question, (answer) => {
      rl.close()
      resolve(answer)
    })
  })
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  if (!env.mongoUri) {
    console.error('[bootstrap] MONGODB_URI is not set in shopa2z/server/.env.')
    process.exit(1)
  }

  const conn = await connectDatabase()
  if (!conn.connected) {
    console.error(`[bootstrap] Failed to connect to MongoDB: ${conn.reason}`)
    process.exit(1)
  }

  try {
    const existing = await User.exists({ role: ROLES.SUPER_ADMIN })
    if (existing) {
      console.error('[bootstrap] Refused: a SUPER_ADMIN account already exists in this database.')
      process.exitCode = 1
    } else {
      const fullName = process.env.BOOTSTRAP_NAME || (await promptLine('Super Admin Full Name: '))
      const email = process.env.BOOTSTRAP_EMAIL || (await promptLine('Super Admin Email: '))
      const phone = process.env.BOOTSTRAP_PHONE || (await promptLine('Super Admin Mobile (optional, 10 digits): '))
      const password = process.env.BOOTSTRAP_PASSWORD || (await promptHidden('Super Admin Password (min 8, letter + number): '))
      if (!process.env.BOOTSTRAP_PASSWORD) {
        const confirm = await promptHidden('Confirm Password: ')
        if (password !== confirm) throw new Error('Passwords do not match.')
      }

      const created = await bootstrapSuperAdmin({ fullName, email, phone: phone.trim() || undefined, password })
      console.log('[bootstrap] SUPER_ADMIN created successfully:', JSON.stringify({
        id: created.id,
        fullName: created.fullName,
        email: created.email,
        role: created.role,
        accountStatus: created.accountStatus,
      }))
      console.log('[bootstrap] Password reset procedure: use POST /api/v1/auth/forgot-password or a dedicated recovery command.')
    }
  } catch (err) {
    console.error(`[bootstrap] Error: ${err.message}`)
    process.exitCode = 1
  } finally {
    await disconnectDatabase()
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
  }
}
