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

export async function connectDatabase() {
  attachConnectionListeners()

  if (!env.mongoUri) {
    console.warn('[db] MONGODB_URI is not set. Starting server without a database connection.')
    return { connected: false, reason: 'MONGODB_URI not configured' }
  }

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: env.mongo.serverSelectionTimeoutMS,
      connectTimeoutMS: env.mongo.connectTimeoutMS,
      socketTimeoutMS: env.mongo.socketTimeoutMS,
      maxPoolSize: env.mongo.maxPoolSize,
      minPoolSize: env.mongo.minPoolSize,
      maxIdleTimeMS: env.mongo.maxIdleTimeMS,
    })
    return { connected: true }
  } catch (err) {
    console.error(`[db] Failed to connect to MongoDB: ${err.message}`)
    return { connected: false, reason: err.message }
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState === 0) return
  await mongoose.connection.close()
}
