import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { cashfreeConfig, createCashfreeOrder, confirmCashfree, validCashfreeWebhook } from './cashfree.js'

const id = '1'.repeat(32)
const order = { order_id: 'cf_' + id, order_status: 'PAID', order_amount: 123.45, order_currency: 'INR' }
const payment = { order_id: order.order_id, cf_payment_id: 123, payment_currency: 'INR', payment_amount: 123.45, payment_status: 'SUCCESS', is_captured: true }
const tx = { id, amount: '123.45', currency: 'INR', razorpayOrderId: order.order_id, checkoutData: { paymentMethod: 'Cashfree', gatewayMode: 'sandbox' } }
const env = { CASHFREE_APP_ID: 'test', CASHFREE_SECRET_KEY: 'secret', CASHFREE_MODE: 'sandbox', NODE_ENV: 'test' }
Object.assign(process.env, env)

test('production cannot accept sandbox or missing credentials', () => {
  assert.equal(cashfreeConfig({ ...env, NODE_ENV: 'production' }).configured, false)
  assert.equal(cashfreeConfig({}).configured, false)
  assert.equal(cashfreeConfig({ ...env, CASHFREE_MODE: 'production', NODE_ENV: 'production' }).configured, true)
})

test('server creates a session using the verified rupee amount', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://sandbox.cashfree.com/pg/orders')
    const body = JSON.parse(options.body)
    assert.equal(body.order_amount, 123.45)
    assert.equal(body.customer_details.customer_phone, '9999999999')
    return Response.json({ ...order, payment_session_id: 'sample' })
  })
  assert.deepEqual(await createCashfreeOrder(id, 123.45, '919999999999', 'test@example.com'), { id: order.order_id, session: 'sample' })
})

test('require matching order, amount, currency, successful capture and environment', async t => {
  let current = order, attempt = payment
  t.mock.method(globalThis, 'fetch', async url => Response.json(url.endsWith('/payments') ? [attempt] : current))
  assert.equal((await confirmCashfree(tx)).amount, 12345)
  for (const patch of [{payment_amount: 1}, {payment_currency: 'USD'}, {payment_status:'PENDING'}, {order_id:'wrong'}, {is_captured:false}]) {
    attempt = { ...payment, ...patch }
    assert.equal(await confirmCashfree(tx), null)
  }
  current = { ...order, order_status: 'ACTIVE' }
  assert.equal(await confirmCashfree(tx), null)
  current = { ...order, order_amount: 1 }
  await assert.rejects(confirmCashfree(tx), /mismatch/)
  await assert.rejects(confirmCashfree({ ...tx, checkoutData: { paymentMethod: 'Razorpay' } }), /gateway/)
})

test('webhook verification requires unchanged timestamp and raw bytes', () => {
  const raw = Buffer.from('{"amount":123.40}')
  const signature = createHmac('sha256', 'secret').update('1234').update(raw).digest('base64')
  assert.equal(validCashfreeWebhook(raw, '1234', signature), true)
  assert.equal(validCashfreeWebhook(raw, '1235', signature), false)
  assert.equal(validCashfreeWebhook(Buffer.from('{"amount":123.4}'), '1234', signature), false)
  assert.equal(validCashfreeWebhook(raw, '1234', ''), false)
})
