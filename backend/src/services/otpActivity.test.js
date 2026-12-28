import test from 'node:test';
import assert from 'node:assert/strict';
import { describeAttempt } from './otpActivity.js';

test('activity separates delivery and verification, including previous codes and old records', () => {
  const row = { status: 'Accepted', createdMs: 1000, expiresAtMs: 601000, active: 21, resendCount: 1, lastResentAtMs: 41000 };
  const pending = describeAttempt(row, 50000);
  assert.equal(pending.verification, 'Awaiting code');
  assert.equal(pending.retryAt, 71000);
  assert.equal(pending.status, 'Accepted');
  assert.equal(describeAttempt(row, 601000).verification, 'Expired');
  assert.equal(describeAttempt({...row, active: null}, 50000).verification, 'Replaced');
  assert.equal(describeAttempt({...row, verifiedMs: 50000}, 800000).verification, 'Verified');
  assert.equal(describeAttempt({...row, verifiedMs: 50000}, 800000).remaining, 0);
  assert.equal(describeAttempt({createdMs: 1000}, 50000).verification, 'Unavailable');
});
