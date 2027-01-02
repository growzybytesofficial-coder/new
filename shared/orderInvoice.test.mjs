import test from 'node:test'
import assert from 'node:assert/strict'
import { invoiceFromOrder, invoiceSummary } from './orderInvoice.mjs'

const order = {
  _id: 'order-test', customerName: 'Example Buyer', shippingState: 'Uttar Pradesh',
  createdAt: '2026-12-29T12:00:00Z', processingFee: 177, totalAmount: 3617,
  items: [{ name: 'Adaptor', qty: 8, price: 430, originalPrice: 440, instantCashback: 80 }],
}
const numbers = { orderId: 'ITS-ORD-2026-0012', invoiceNumber: 'ITS-12-26-27' }

test('order PDF keeps the assigned numbers and charges cashback and fee once', () => {
  const data = invoiceFromOrder(order, numbers, {}, 18)
  const { totals } = invoiceSummary(data, 18)
  assert.equal(data.invoiceNumber, numbers.invoiceNumber)
  assert.equal(data.orderId, numbers.orderId)
  assert.equal(data.sourceOrderId, order._id)
  assert.equal(data.billingName, order.customerName)
  assert.equal(totals.itemsSubtotal, 3440)
  assert.equal(totals.taxableSubtotal, 2915.25)
  assert.equal(totals.finalAmount, 3617)
})

test('alternate billing, wallet and coupon are applied to the customer copy', () => {
  const data = invoiceFromOrder({
    ...order, billingAddress: { name: 'Example Company', state: 'Delhi' },
    walletUsed: 100, totalAmount: 3597,
    items: [{ ...order.items[0], couponDiscount: 20 }],
  }, numbers, {}, 18)
  assert.equal(data.billingName, 'Example Company')
  assert.equal(data.shippingName, order.customerName)
  assert.equal(invoiceSummary(data, 18).totals.finalAmount, 3497)
})

test('order PDF shows buyer company and respects an alternate billing company', () => {
  const buyer = { ...order, companyName: 'Example Traders' }
  const pdf = invoiceFromOrder(buyer, numbers, {}, 18)
  assert.equal(pdf.billingCompany, buyer.companyName)
  assert.equal(pdf.shippingCompany, buyer.companyName)
  const alternate = invoiceFromOrder({
    ...buyer, billingAddress: { company: 'Example Billing' },
  }, numbers, {}, 18)
  assert.equal(alternate.billingCompany, 'Example Billing')
  assert.equal(alternate.shippingCompany, buyer.companyName)
  assert.equal(invoiceFromOrder(order, numbers, {}, 18).billingCompany, '')
})
