import { connectDatabase, disconnectDatabase, getDatabaseStatus } from '../config/database.js'
import { env } from '../config/environment.js'

if (!env.mongoUri) {
  console.error('[verify:db] MONGODB_URI is not set in shopa2z/server/.env.')
  process.exit(1)
}

const result = await connectDatabase()
console.log('[verify:db] Status:', JSON.stringify(getDatabaseStatus(), null, 2))
await disconnectDatabase()

if (!result.connected) {
  console.error(`[verify:db] Connection failed: ${result.reason}`)
  process.exit(1)
}
console.log('[verify:db] MongoDB connection verified successfully.')
