import { createHmac, timingSafeEqual } from 'node:crypto'

export function cashfreeConfig(env = process.env) {
  const mode = env.CASHFREE_MODE || 'sandbox'
  const allowed = mode === 'production' || (mode === 'sandbox' && env.NODE_ENV !== 'production')
  return { mode, configured: Boolean(allowed && env.CASHFREE_APP_ID?.trim() && env.CASHFREE_SECRET_KEY?.trim()) }
}

async function request(path, body) {
  const { mode, configured } = cashfreeConfig()
  if (!configured) throw new Error('Cashfree configuration unavailable')
  const host = mode === 'production' ? 'api.cashfree.com' : 'sandbox.cashfree.com'
  const response = await fetch('https://' + host + '/pg/orders' + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      'x-client-id': process.env.CASHFREE_APP_ID.trim(),
      'x-client-secret': process.env.CASHFREE_SECRET_KEY.trim(),
      'x-api-version': '2025-01-01',
      'content-type': 'application/json'
    },
    body: body && JSON.stringify(body),
    redirect: 'error', signal: AbortSignal.timeout(15000)
  })
  if (!response.ok) throw new Error('Cashfree HTTP ' + response.status)
  return response.json()
}

export async function createCashfreeOrder(id, amount, phone, email) {
  const orderId = 'cf_' + id
  const result = await request('', {
    order_id: orderId, order_amount: amount, order_currency: 'INR',
    customer_details: { customer_id: id, customer_phone: phone.slice(-10), customer_email: email }
  })
  if (result.order_id !== orderId || !result.payment_session_id ||
      Number(result.order_amount) !== amount || result.order_currency !== 'INR') {
    throw new Error('Invalid Cashfree checkout')
  }
  return { id: orderId, session: result.payment_session_id }
}

export function validCashfreeWebhook(raw, timestamp, signature, secret = process.env.CASHFREE_SECRET_KEY) {
  if (!Buffer.isBuffer(raw) || !timestamp || !signature || !secret?.trim()) return false
  const expected = createHmac('sha256', secret.trim()).update(timestamp).update(raw).digest('base64')
  const received = Buffer.from(signature)
  return received.length === expected.length && timingSafeEqual(received, Buffer.from(expected))
}

// Legacy provider ID columns are shared with historical Razorpay transactions.
export async function confirmCashfree(tx) {
  const id = tx.razorpayOrderId
  if (tx.checkoutData.paymentMethod !== 'Cashfree' || id !== 'cf_' + tx.id ||
      tx.checkoutData.gatewayMode !== cashfreeConfig().mode) throw new Error('Wrong gateway or mode')
  const path = '/' + encodeURIComponent(id)
  const order = await request(path)
  const amount = Number(tx.amount)
  if (order.order_id !== id || order.order_currency !== tx.currency || tx.currency !== 'INR' ||
      Number(order.order_amount) !== amount || !(amount > 0)) throw new Error('Cashfree order mismatch')
  if (order.order_status !== 'PAID') return null
  const payments = await request(path + '/payments')
  const paid = payments.find(p => p.order_id === id && p.payment_status === 'SUCCESS' &&
    p.is_captured !== false && p.cf_payment_id && Number(p.payment_amount) === amount && p.payment_currency === tx.currency)
  if (!paid) return null
  return { id: String(paid.cf_payment_id), order_id: id, amount: Math.round(amount * 100),
    currency: tx.currency, status: 'captured', method: paid.payment_group }
}
