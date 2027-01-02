import test from 'node:test';
import assert from 'node:assert/strict';
import { productPatch, productValue } from '../../../shared/bulkProduct.mjs';
import { toStorefrontProduct } from './storefrontProduct.js';
import { getBulkPricingTier } from './productPricing.js';
import { saveRecords } from '../../../admin/src/utils/saveRecords.js';

const row = { price: 100, purchaseRate: 100, supplierMargin: 20, retailPercentage: 10, stock: 12 };
const patch = (key, mode, value) => productPatch(row, { key, mode, value });

test('retail and wholesale previews match storefront pricing', () => {
  const retail = patch('retailPercentage', 'set', '-5');
  assert.equal(retail.retailPrice, 114);
  assert.equal(toStorefrontProduct({ ...row, ...retail }).price, 114);
  const wholesale = patch('price', 'raise', '25');
  assert.equal(wholesale.price, 150);
  assert.equal(toStorefrontProduct({ ...row, ...wholesale }).price, 165);
  assert.equal(productValue(row, 'price'), 120);
});

test('invalid values cannot generate product changes', () => {
  for (const args of [['stock', 'subtract', '13'], ['stock', 'add', '0.5'], ['stock', 'set', ''],
    ['minSaleQty', 'set', '0'], ['retailPercentage', 'set', '-100'], ['unknown', 'set', '10']]) {
    assert.throws(() => patch(...args));
  }
  assert.deepEqual(patch('stock', 'subtract', '12'), { stock: 0 });
  assert.deepEqual(patch('mrp', 'set', '220'), { mrp: 220, oldPrice: 220 });
});

test('quantity offers preserve other tiers and apply at checkout thresholds', () => {
  const edited = productPatch(row, { key: 'bulkPricing', mode: 'cashback', quantity: '5', value: '12.25' });
  assert.deepEqual(getBulkPricingTier(edited, 5), { minQty: 5, type: 'cashback', value: 12.25 });
  assert.equal(getBulkPricingTier(edited, 20).type, 'discount');
  assert.throws(() => productPatch(row, { key: 'bulkPricing', mode: 'discount', quantity: '5', value: '101' }));
});

test('only confirmed records merge after partial failures', async () => {
  const items = ['a', 'b', 'c'].map(id => ({ id, label: id, patch: { status: 'Active' } }));
  let outcome;
  await assert.rejects(saveRecords(items, async id => {
    if (id === 'b') throw Error('offline');
    return { _id: id, status: id === 'c' ? 'Suspended' : 'Active' };
  }, (saved, failed) => { outcome = [Array.from(saved.keys()), failed.sort()]; }, () => {}), /1 saved, 2 failed/);
  assert.deepEqual(outcome, [['a'], ['b', 'c']]);
});

test('stock status preserves the badge and units across bulk updates', () => {
  const product = { ...row, badge: 'Popular' };
  const apply = (p, key, value) => ({ ...p, ...productPatch(p, {key, value, mode:'set'}) });
  const out = apply(product, 'availability', 'Out of Stock');
  assert.equal(out.stock, product.stock);
  assert.equal(productValue(out, 'availability'), 'Out of Stock');
  assert.equal(productValue(out, 'badge'), 'Popular');
  const changed = apply(out, 'badge', 'Sale');
  assert.equal(changed.badge, 'Out of Stock');
  const back = apply(changed, 'availability', 'In Stock');
  assert.equal(back.badge, 'Sale');
  assert.equal(back.savedPromoBadge, null);
  assert.throws(() => apply({...out, stock:0}, 'availability', 'In Stock'), /positive stock/);
});
