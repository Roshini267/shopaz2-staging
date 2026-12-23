import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { describe, it } from 'node:test'

process.env.NODE_ENV = 'test'

const { env } = await import('../src/config/environment.js')
const { dispatchExternalAlert } = await import('../src/services/notification.service.js')
const {
  createGatewayOrder,
  getPaymentStatus,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} = await import('../src/services/payment.service.js')
const { getStorageStatus } = await import('../src/services/storage.service.js')

describe('Phase 10.13 Production Readiness Adapters', () => {
  it('payment service stays in DEMO mode and blocks live order creation when unconfigured', async () => {
    const status = getPaymentStatus()
    assert.equal(status.mode, 'demo')
    assert.equal(status.provider, 'demo')
    await assert.rejects(() => createGatewayOrder(), (err) => err.statusCode === 501)
  })

  it('Razorpay signature helpers reject when unconfigured and verify valid/tampered HMAC-SHA256 signatures', () => {
    const prevKey = env.payment.razorpayKeySecret
    const prevHook = env.payment.razorpayWebhookSecret
    try {
      env.payment.razorpayKeySecret = ''
      env.payment.razorpayWebhookSecret = ''
      assert.throws(() => verifyRazorpayPaymentSignature({ orderId: 'order_1', paymentId: 'pay_1', signature: 'abc' }), (err) => err.statusCode === 503)
      assert.throws(() => verifyRazorpayWebhookSignature('{"event":"payment.captured"}', 'abc'), (err) => err.statusCode === 503)

      // Test strictly in-memory with throwaway local test secrets (never real credentials)
      const testSecret = crypto.randomBytes(16).toString('hex')
      const testWebhook = crypto.randomBytes(16).toString('hex')
      env.payment.razorpayKeySecret = testSecret
      env.payment.razorpayWebhookSecret = testWebhook

      const validPaySig = crypto.createHmac('sha256', testSecret).update('order_test|pay_test').digest('hex')
      assert.equal(verifyRazorpayPaymentSignature({ orderId: 'order_test', paymentId: 'pay_test', signature: validPaySig }), true)
      assert.equal(verifyRazorpayPaymentSignature({ orderId: 'order_test', paymentId: 'pay_test', signature: 'bad' }), false)
      assert.equal(verifyRazorpayPaymentSignature({ orderId: 'order_test', paymentId: 'pay_tampered', signature: validPaySig }), false)

      const rawPayload = JSON.stringify({ event: 'payment.captured', id: 'evt_test' })
      const validHookSig = crypto.createHmac('sha256', testWebhook).update(rawPayload).digest('hex')
      assert.equal(verifyRazorpayWebhookSignature(rawPayload, validHookSig), true)
      assert.equal(verifyRazorpayWebhookSignature(rawPayload + ' ', validHookSig), false)
    } finally {
      env.payment.razorpayKeySecret = prevKey
      env.payment.razorpayWebhookSecret = prevHook
    }
  })

  it('communication stub refuses to send external messages without configured provider', async () => {
    for (const ch of ['email', 'sms', 'whatsapp']) {
      const res = await dispatchExternalAlert(ch, 'test@example.com', 'Test')
      assert.equal(res.sent, false)
      assert.equal(res.configured, false)
      assert.equal(res.channel, ch)
    }
  })

  it('storage status accurately reports local non-persistent driver by default', () => {
    const st = getStorageStatus()
    assert.equal(st.driver, 'local')
    assert.equal(st.persistent, false)
    assert.equal(st.cloudConfigured, false)
  })
})
