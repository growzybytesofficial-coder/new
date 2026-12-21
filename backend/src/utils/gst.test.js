import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateTaxAmount, normalizeGstRate } from './gst.js';

test('zero GST rate stays zero for checkout tax calculations', () => {
  assert.equal(normalizeGstRate(0), 0);
  assert.equal(calculateTaxAmount(1000, 0), 0);
});

test('invalid configured GST rates fall back to 18 percent', () => {
  assert.equal(normalizeGstRate('invalid'), 18);
  assert.equal(calculateTaxAmount(1000, 'invalid'), 180);
});
