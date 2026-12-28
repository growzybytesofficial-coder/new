import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateInvoiceTax, resolveIndianStateCode } from './invoiceTax.js';

test('resolves state codes from GSTINs and place-of-supply names', () => {
  assert.equal(resolveIndianStateCode('Agra, Uttar Pradesh', '19EAQPA1144B1Z3'), '09');
  assert.equal(resolveIndianStateCode('DOMKAL WEST BENGAL MURSHIDABAD'), '19');
  assert.equal(resolveIndianStateCode('Unknown state', '', '07'), '07');
});

test('extracts local CGST and SGST from unchanged GST-inclusive item prices', () => {
  const totals = calculateInvoiceTax([
    { qty: 2, unitPrice: 100, taxRate: 18 },
  ], '09', '09');

  assert.equal(totals.grossSubtotal, 200);
  assert.equal(totals.taxableSubtotal, 169.49);
  assert.equal(totals.totalTaxAmount, 30.51);
  assert.equal(totals.cgstAmount, 15.25);
  assert.equal(totals.sgstAmount, 15.26);
  assert.equal(totals.igstAmount, 0);
  assert.deepEqual(totals.taxRows.map((row) => row.label), ['CGST (9%)', 'SGST (9%)']);
});

test('calculates IGST for a different place-of-supply state', () => {
  const totals = calculateInvoiceTax([
    { qty: 10, unitPrice: 110, taxRate: 18 },
    { qty: 5, unitPrice: 184, taxRate: 18 },
    { qty: 5, unitPrice: 300, taxRate: 18 },
    { qty: 10, unitPrice: 150, taxRate: 18 },
    { qty: 200, unitPrice: 11, taxRate: 18 },
  ], '09', '19');

  assert.equal(totals.grossSubtotal, 7220);
  assert.equal(totals.taxableSubtotal, 6118.65);
  assert.equal(totals.totalTaxAmount, 1101.35);
  assert.equal(totals.cgstAmount, 0);
  assert.equal(totals.sgstAmount, 0);
  assert.equal(totals.igstAmount, 1101.35);
  assert.deepEqual(totals.itemTaxAmounts, [167.8, 140.34, 228.81, 228.81, 335.59]);
  assert.deepEqual(totals.taxRows, [{ label: 'IGST (18%)', amount: 1101.35 }]);
});

test('keeps the total tax consistent when paise need rounding', () => {
  const totals = calculateInvoiceTax([
    { qty: 1, unitPrice: 0.05, taxRate: 18 },
  ], '09', '09');

  assert.equal(totals.totalTaxAmount, 0.01);
  assert.equal(totals.cgstAmount + totals.sgstAmount, totals.totalTaxAmount);
});

test('uses the configured GST rate when a saved invoice item has no rate', () => {
  const totals = calculateInvoiceTax([
    { qty: 1, unitPrice: 100 },
  ], '09', '19', 18);

  assert.equal(totals.totalTaxAmount, 15.25);
  assert.equal(totals.igstAmount, 15.25);
});

test('uses the configured GST rate for legacy zero-rate item data', () => {
  const totals = calculateInvoiceTax([
    { qty: 1, unitPrice: 100, taxRate: 0 },
  ], '09', '19', 18);

  assert.equal(totals.totalTaxAmount, 15.25);
});

test('applies extra discounts before extracting included GST', () => {
  const totals = calculateInvoiceTax([
    { qty: 1, unitPrice: 118, taxRate: 18 },
  ], '09', '19', 18, 18);

  assert.equal(totals.appliedExtraDiscount, 18);
  assert.equal(totals.grossSubtotal, 100);
  assert.equal(totals.taxableSubtotal, 84.75);
  assert.equal(totals.totalTaxAmount, 15.25);
});

import { inclusiveOrderItems, orderTaxRows } from './invoiceTax.js';

test('checkout preserves inclusive prices and splits GST by destination', () => {
  const input = [[10,110],[5,184],[5,300],[10,150],[200,11]].map(([qty,price]) =>
    ({qty,price,lineTotal:qty*price}));
  const rows = inclusiveOrderItems(input,0,18,{storeGstin:'09'});
  assert.equal(rows.reduce((n,row)=>n+row.totalWithTax,0),7220);
  assert.deepEqual(orderTaxRows(rows,18,'West Bengal'),[{label:'IGST (18%)',amount:1101.35}]);
  assert.deepEqual(orderTaxRows(rows,18,'UP'),[{label:'CGST (9%)',amount:550.67},{label:'SGST (9%)',amount:550.68}]);
  assert.equal(orderTaxRows(rows,18,'')[0].label,'GST (18%)');
});

test('checkout honors coupons, zero rates and the configured seller state', () => {
  const items = [{lineTotal:130,price:130,qty:1}];
  const rows = inclusiveOrderItems(items,12,18,{storeGstin:'19'});
  assert.equal(rows[0].taxableAmount,100);
  assert.equal(rows[0].totalWithTax,118);
  assert.equal(orderTaxRows(rows,18,'Uttar Pradesh')[0].amount,18);
  assert.equal(orderTaxRows(rows,18,'WB')[0].amount,9);
  assert.equal(inclusiveOrderItems(items,12,0)[0].gstAmount,0);
});

import { billLines, storeGstRate } from './invoiceTax.js';

test('Agra invoice with legacy zero rates keeps the paid total', () => {
  for (const state of ['Uttarpradesh', 'Agra Uttar Pradesh', 'UP', 'U.P.', '09', 'Agra']) {
    assert.equal(resolveIndianStateCode(state), '09');
  }
  const items = [[2556,100],[1,350],[2,36]].map(([qty,price]) =>
    ({qty,price,unitPrice:price,taxRate:0,totalWithTax:qty*price}));
  const rate = storeGstRate(0);
  const totals = calculateInvoiceTax(items,'09',resolveIndianStateCode('Uttarpradesh'),rate);
  assert.equal(totals.grossSubtotal,256022);
  assert.equal(totals.taxableSubtotal,216967.80);
  assert.equal(totals.cgstAmount,19527.10);
  assert.equal(totals.sgstAmount,19527.10);
  const rows = billLines({items,gstRate:0});
  assert.deepEqual(rows.map(row=>row.taxableAmount),[216610.17,296.61,61.02]);
  assert.deepEqual(orderTaxRows(rows,rate,'Uttarpradesh'),totals.taxRows);
  assert.deepEqual(orderTaxRows(rows,rate,'WestBengal'),[{label:'IGST (18%)',amount:39054.20}]);
});
