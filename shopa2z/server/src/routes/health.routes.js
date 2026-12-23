import { Router } from 'express'
import { getDatabaseStatus } from '../config/database.js'
import { env } from '../config/environment.js'
import { getPaymentStatus } from '../services/payment.service.js'
import { getStorageStatus } from '../services/storage.service.js'

const router = Router()

router.get('/', (_req, res) => {
  const database = getDatabaseStatus()

  res.status(200).json({
    status: 'ok',
    service: 'shopez-api',
    timestamp: new Date().toISOString(),
    environment: env.nodeEnv,
    database,
    integrations: {
      payment: getPaymentStatus(),
      storage: getStorageStatus(),
    },
  })
})

router.get('/ready', (_req, res) => {
  const database = getDatabaseStatus()
  const ready = database.connected
  res.status(ready ? 200 : 503).json({
    status: ready ? 'ready' : 'not_ready',
    service: 'shopez-api',
    timestamp: new Date().toISOString(),
    database,
  })
})

export default router
