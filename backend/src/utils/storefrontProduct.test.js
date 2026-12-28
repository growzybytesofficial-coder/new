import test from 'node:test';
import assert from 'node:assert/strict';
import { toStorefrontProduct } from './storefrontProduct.js';

test('storefront visitors receive retail price without internal price fields', () => {
  const product = toStorefrontProduct({
    id: 'camera',
    price: 105,
    retailPrice: 100,
    purchaseRate: 90,
    supplierMargin: 16.67,
    retailPercentage: -5,
    salePrice: 105,
  });

  assert.equal(product.price, 99.75);
  assert.equal(product.retailPrice, 99.75);
  assert.equal('purchaseRate' in product, false);
  assert.equal('supplierMargin' in product, false);
  assert.equal('retailPercentage' in product, false);
  assert.equal('salePrice' in product, false);
});

test('authenticated customers receive wholesale price', () => {
  const product = toStorefrontProduct({ price: 105, retailPrice: 100 }, true);

  assert.equal(product.price, 105);
  assert.equal(product.retailPrice, 100);
});

test('authenticated price uses the saved wholesale sale price when it differs from the base field', () => {
  const product = toStorefrontProduct({
    price: 100,
    salePrice: 105,
    retailPrice: 100,
  }, true);

  assert.equal(product.price, 105);
});

test('legacy products calculate wholesale price from base rate and saved supplier margin', () => {
  const product = {
    price: 71,
    purchaseRate: 75,
    supplierMargin: 20,
    retailPercentage: -5,
    retailPrice: 71,
  };

  assert.equal(toStorefrontProduct(product, true).price, 90);
  assert.equal(toStorefrontProduct(product).price, 85.5);
});

test('retail percentage is calculated from wholesale price, not the old purchase rate', () => {
  const product = toStorefrontProduct({
    price: 90,
    salePrice: 90,
    retailPercentage: -5,
    purchaseRate: 75,
    retailPrice: 71,
  });

  assert.equal(product.price, 85.5);
});

test('products without a configured retail price fall back to their listed price', () => {
  const product = toStorefrontProduct({ price: 105, retailPrice: null });

  assert.equal(product.price, 105);
});

test('saved decimal wholesale survives reload and retail rounds only to paise', () => {
  const item = { price: '10.50', purchaseRate: '10.50', supplierMargin: '0.00',
    salePrice: '10.50', retailPercentage: '-5.00', retailPrice: '10.00' };
  assert.equal(toStorefrontProduct(item, true).price, 10.5);
  assert.equal(toStorefrontProduct(item).price, 9.98);
  assert.equal(toStorefrontProduct({ ...item, retailPercentage: 0 }).price, 10.5);
  assert.equal(toStorefrontProduct({ ...item, purchaseRate: '10.25' }, true).price, 10.25);
});
