import test from 'node:test';
import assert from 'node:assert/strict';
import { stockIssue } from '../../../shared/cartStock.mjs';

test('bulk orders are limited by live inventory', () => {
  const product = { stock: 5000, isActive: true };
  assert.equal(stockIssue(product, 4948), '');
  assert.equal(stockIssue(product, 5000), '');
  assert.equal(stockIssue(product, 5001), 'Only 5,000 in stock');
  for (const qty of [0, -1, 1.25, Infinity, NaN]) {
    assert.equal(stockIssue(product, qty), 'Invalid quantity');
  }
});

test('cart distinguishes missing, hidden and out-of-stock products', () => {
  assert.equal(stockIssue(undefined, 1), 'No longer available');
  assert.equal(stockIssue({ stock: 20, isActive: false }, 1), 'No longer available');
  assert.equal(stockIssue({ stock: 0 }, 1), 'Out of stock');
});
test('out of stock badges override positive inventory until removed', () => {
  for (const badge of ['Out of Stock', ' OUT OF STOCK ', 'SoldOut']) {
    assert.equal(stockIssue({ stock: 20, badge }, 1), 'Out of stock');
  }
  assert.equal(stockIssue({ stock: 20, badge: 'In Stock' }, 1), '');
});
