import mongoose from 'mongoose'
import { env } from './environment.js'

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

let listenersAttached = false

function attachConnectionListeners() {
  if (listenersAttached) return
  listenersAttached = true

  mongoose.connection.on('connected', () => {
    console.log(`[db] MongoDB connected (${mongoose.connection.name || 'default'})`)
  })

  mongoose.connection.on('error', (err) => {
    console.error(`[db] MongoDB connection error: ${err.message}`)
  })

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected')
  })

  mongoose.connection.on('reconnected', () => {
    console.log('[db] MongoDB reconnected')
  })
}

export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState
  return {
    configured: Boolean(env.mongoUri),
    connected: readyState === 1,
    state: READY_STATE_LABELS[readyState] ?? 'unknown',
    readyState,
  }
}

function getSafeUriDiagnostics(uri) {
  const raw = String(uri || '')
  const trimmed = raw.trim()
  const schemeMatch = trimmed.match(/^(mongodb(?:\+srv)?):\/\//i)
  const hasQuotes = /^["']|["']$/.test(trimmed)
  const hasRepeatedPrefix = /^MONGODB_URI=/i.test(trimmed)
  const afterScheme = schemeMatch ? trimmed.slice(schemeMatch[0].length) : ''
  const lastAt = afterScheme.lastIndexOf('@')
  const hostAndRest = lastAt >= 0 ? afterScheme.slice(lastAt + 1) : ''
  const hasDbPath = /^[^/?#]+\/[^?#]+/.test(hostAndRest)
  const hasAuthSource = /[?&]authSource=/i.test(trimmed)
  return {
    scheme: schemeMatch ? schemeMatch[1].toLowerCase() : 'invalid',
    hasQuotes,
    hasRepeatedPrefix,
    hasDbPath,
    hasAuthSource,
  }
}

function classifyConnectionError(err) {
  const msg = String(err?.message || '')
  const code = err?.code ?? err?.codeName ?? null
  if (/bad auth|authentication failed/i.test(msg) || code === 18 || code === 8000) {
    return { category: 'AUTH_FAILED', hint: 'Verify database username/password in Atlas Database Access, URL-encode special password characters, and ensure user has readWrite permission on the target database.' }
  }
  if (/invalid scheme/i.test(msg)) {
    return { category: 'INVALID_SCHEME', hint: 'MONGODB_URI must start literally with mongodb:// or mongodb+srv:// with no surrounding quotes or MONGODB_URI= prefix.' }
  }
  if (/whitelist|ssl alert number 80|tlsv1 alert/i.test(msg)) {
    return { category: 'IP_NOT_ALLOWED', hint: 'Add the server outbound IP address(es) to MongoDB Atlas Network Access and wait until Active.' }
  }
  if (/ENOTFOUND|querySrv/i.test(msg)) {
    return { category: 'DNS_ERROR', hint: 'Verify the Atlas cluster hostname in MONGODB_URI.' }
  }
  if (/timed out|ServerSelectionError/i.test(msg)) {
    return { category: 'TIMEOUT', hint: 'Confirm the Atlas cluster is Active (not paused) and Network Access allows this host.' }
  }
  return { category: 'CONNECTION_ERROR', hint: 'Inspect Atlas cluster health, Network Access, and Database Access settings.' }
}

export async function connectDatabase({ retries = env.isTest ? 0 : 2, retryDelayMs = 2000 } = {}) {
  attachConnectionListeners()

  if (!env.mongoUri) {
    console.warn('[db] MONGODB_URI is not set. Starting server without a database connection.')
    return { connected: false, reason: 'MONGODB_URI not configured' }
  }

  const diagnostics = getSafeUriDiagnostics(env.mongoUri)
  let lastResult = { connected: false, reason: 'Unknown connection error', category: 'CONNECTION_ERROR' }

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      await mongoose.connect(env.mongoUri, {
        serverSelectionTimeoutMS: env.mongo.serverSelectionTimeoutMS,
        connectTimeoutMS: env.mongo.connectTimeoutMS,
        socketTimeoutMS: env.mongo.socketTimeoutMS,
        maxPoolSize: env.mongo.maxPoolSize,
        minPoolSize: env.mongo.minPoolSize,
        maxIdleTimeMS: env.mongo.maxIdleTimeMS,
      })
      return { connected: true, attempts: attempt + 1 }
    } catch (err) {
      const info = classifyConnectionError(err)
      lastResult = { connected: false, reason: err.message, category: info.category, attempts: attempt + 1 }
      console.error(`[db] Failed to connect to MongoDB (attempt ${attempt + 1}/${retries + 1}): ${err.message}`)
      console.error(
        `[db] Diagnostics: category=${info.category} code=${err?.code ?? 'none'} scheme=${diagnostics.scheme} hasQuotes=${diagnostics.hasQuotes} hasRepeatedPrefix=${diagnostics.hasRepeatedPrefix} hasDbPath=${diagnostics.hasDbPath} hasAuthSource=${diagnostics.hasAuthSource}`,
      )
      console.error(`[db] Hint: ${info.hint}`)
      // Never retry deterministic config/credential errors.
      if (info.category === 'INVALID_SCHEME' || info.category === 'AUTH_FAILED') {
        break
      }
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, retryDelayMs * (attempt + 1)))
      }
    }
  }

  return lastResult
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState === 0) return
  await mongoose.connection.close()
}
