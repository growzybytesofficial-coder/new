import test from 'node:test'
import assert from 'node:assert/strict'
import { bestBulkOffer, calculateBulkPricing } from './bulkPricing.js'

const product = { price: 158, stock: 50 }
test('preview matches cart price at the best in-stock quantity', () => {
  for (const stock of [4, 5, 19, 20, 49, 50]) {
    const row = { ...product, stock }
    const offer = bestBulkOffer(row)
    const prices = Array.from({ length: stock }, (_, i) => calculateBulkPricing(row, i + 1).unitPrice)
    assert.equal(offer?.unitPrice ?? row.price, Math.min(...prices))
    if (offer) assert.equal(offer.qty, prices.indexOf(offer.unitPrice) + 1)
  }
  assert.equal(bestBulkOffer({ ...product, stock: 5 }).unitPrice, 150.1)
})

test('skip unavailable or disabled offers', () => {
  assert.equal(bestBulkOffer({ ...product, bulkPricing: [] }), null)
  assert.equal(bestBulkOffer({ ...product, badge: 'Out of Stock' }), null)
})

test('compare cashback and discounts by unit price and respect tier boundaries', () => {
  const bulkPricing = [{ minQty: 10, type: 'discount', value: 5 }, { minQty: 3, type: 'cashback', value: 10 }]
  const offer = bestBulkOffer({ ...product, bulkPricing })
  assert.equal(offer.unitPrice, 148)
  assert.equal(offer.hasProductCashback, true)
  assert.equal(offer.qty, 3)
  assert.equal(offer.maxQty, 9)
})
