import app from './app.js'
import { connectDatabase, disconnectDatabase } from './config/database.js'
import { env } from './config/environment.js'

let server
let shuttingDown = false

async function startServer() {
  const dbResult = await connectDatabase()

  const host = process.env.HOST || '0.0.0.0'
  server = app.listen(env.port, host, () => {
    console.log(`[server] ShopEZ API listening on http://${host}:${env.port}${env.apiPrefix}`)
    console.log(`[server] Environment: ${env.nodeEnv}`)
    console.log(`[server] Allowed CORS origins: ${env.clientOrigins.join(', ')}`)
    console.log(`[server] Health check: http://localhost:${env.port}${env.apiPrefix}/health`)
    console.log(`[server] Readiness check: http://localhost:${env.port}${env.apiPrefix}/health/ready`)
    if (!dbResult.connected) {
      console.warn(`[server] Database is NOT connected (${dbResult.reason}).`)
    }
  })

  server.on('error', (err) => {
    console.error(`[server] HTTP server error: ${err.message}`)
    process.exit(1)
  })
}

async function shutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  console.log(`\n[server] Received ${signal}. Shutting down gracefully...`)

  const forceTimer = setTimeout(() => {
    console.error('[server] Forced shutdown after timeout.')
    process.exit(1)
  }, 10000)
  forceTimer.unref()

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()))
      })
      console.log('[server] HTTP server closed.')
    }
    await disconnectDatabase()
    console.log('[server] Shutdown complete.')
    process.exit(0)
  } catch (err) {
    console.error(`[server] Error during shutdown: ${err.message}`)
    process.exit(1)
  }
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled promise rejection:', reason)
})

process.on('uncaughtException', (err) => {
  console.error('[server] Uncaught exception:', err)
  shutdown('uncaughtException')
})

startServer()
