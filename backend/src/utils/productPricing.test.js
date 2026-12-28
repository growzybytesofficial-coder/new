import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateProductPricing,
  normalizeBulkPricing,
} from './productPricing.js';

test('default wholesale discounts apply only at their configured quantity thresholds', () => {
  const product = { price: 100 };

  assert.equal(calculateProductPricing(product, 4).unitPrice, 100);
  assert.equal(calculateProductPricing(product, 5).unitPrice, 95);
  assert.equal(calculateProductPricing(product, 20).unitPrice, 88);
  assert.equal(calculateProductPricing(product, 50).unitPrice, 80);
});

test('custom tiers use the highest matching minimum quantity and award fixed cashback per unit', () => {
  const product = {
    price: 100,
    bulkPricing: [
      { minQty: 20, type: 'cashback', value: 2.5 },
      { minQty: 5, type: 'discount', value: 10 },
    ],
  };

  assert.equal(calculateProductPricing(product, 10).unitPrice, 90);
  assert.equal(calculateProductPricing(product, 20).unitPrice, 97.5);
  assert.equal(calculateProductPricing(product, 20).instantCashback, 50);
  assert.equal(calculateProductPricing(product, 20).hasProductCashback, true);
});

test('configured discounts begin at the exact minimum quantities', () => {
  const product = {
    price: 100,
    bulkPricing: [
      { minQty: 100, type: 'discount', value: 2 },
      { minQty: 150, type: 'discount', value: 5 },
      { minQty: 350, type: 'discount', value: 15 },
    ],
  };

  assert.equal(calculateProductPricing(product, 99).unitPrice, 100);
  assert.equal(calculateProductPricing(product, 100).unitPrice, 98);
  assert.equal(calculateProductPricing(product, 149).unitPrice, 98);
  assert.equal(calculateProductPricing(product, 150).unitPrice, 95);
  assert.equal(calculateProductPricing(product, 350).unitPrice, 85);
});

test('bulk pricing validation sorts tiers and rejects duplicate thresholds and invalid discounts', () => {
  assert.deepEqual(normalizeBulkPricing([
    { minQty: 20, type: 'discount', value: 12 },
    { minQty: 5, type: 'cashback', value: 10 },
  ]), [
    { minQty: 5, type: 'cashback', value: 10 },
    { minQty: 20, type: 'discount', value: 12 },
  ]);
  assert.throws(
    () => normalizeBulkPricing([
      { minQty: 5, type: 'discount', value: 5 },
      { minQty: 5, type: 'cashback', value: 1 },
    ]),
    { statusCode: 400 }
  );
  assert.throws(
    () => normalizeBulkPricing([{ minQty: 1, type: 'discount', value: 101 }]),
    { statusCode: 400 }
  );
});

import { allocateOrderAmounts } from '../../../shared/price.mjs';
import { calculateBulkPricing } from '../../../frontend/src/utils/bulkPricing.js';

test('instant cashback matches storefront at each quantity threshold', () => {
  const product = { price: 105, bulkPricing: [[15, 1], [25, 2], [50, 5]]
    .map(([minQty, value]) => ({ minQty, type: 'cashback', value })) };
  for (const [qty, cashback, total] of [[14, 0, 1470], [15, 15, 1560], [25, 50, 2575], [50, 250, 5000]]) {
    const result = calculateProductPricing(product, qty);
    assert.deepEqual(result, calculateBulkPricing(product, qty));
    assert.equal(result.instantCashback, cashback);
    assert.equal(result.lineTotal, total);
  }
  assert.equal(calculateProductPricing(product, 50, 4).unitPrice, 0);
});

test('saved mixed cart lines reconcile after coupon and rounded GST', () => {
  const items = [{ lineTotal: 1560 }, { lineTotal: 95.65 }, { lineTotal: 0 }];
  const rows = JSON.parse(JSON.stringify(allocateOrderAmounts(items, 100, 280)));
  const sum = key => rows.reduce((n, row) => n + Math.round(row[key] * 100), 0);
  assert.equal(sum('couponDiscount'), 10000);
  assert.equal(sum('gstAmount'), 28000);
  assert.equal(sum('totalWithTax'), 183565);
});
