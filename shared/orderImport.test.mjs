import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOrderImportStatus } from './orderImport.mjs';

test('normalizes standard and imported dispatch statuses', () => {
  assert.equal(normalizeOrderImportStatus('ReadyToDispatch'), 'Processing');
  assert.equal(normalizeOrderImportStatus('Ready To Dispatch'), 'Processing');
  assert.equal(normalizeOrderImportStatus('Dispatch'), 'Shipped');
  assert.equal(normalizeOrderImportStatus('dispatched'), 'Shipped');
  assert.equal(normalizeOrderImportStatus('dElIvErEd'), 'Delivered');
});

test('leaves unsupported and empty order statuses invalid', () => {
  assert.equal(normalizeOrderImportStatus(''), null);
  assert.equal(normalizeOrderImportStatus('awaiting review'), null);
});
