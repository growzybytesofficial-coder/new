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

test('MSG91 checks the secret and records only delivery fields', async t => {
  const { msg91Webhook } = await import('./otpActivity.js');
  const previous = process.env.MSG91_WEBHOOK_SECRET;
  process.env.MSG91_WEBHOOK_SECRET = 'test-secret';
  t.after(() => {
    if (previous === undefined) delete process.env.MSG91_WEBHOOK_SECRET;
    else process.env.MSG91_WEBHOOK_SECRET = previous;
  });
  const writes = [];
  const handle = msg91Webhook(async (_, args) => writes.push(args));
  const send = async (status, secret = 'test-secret') => {
    let code;
    await handle({
      get: () => secret,
      body: { status, requestId: 'abc123', verified: '1', failureReason: 'DLT mismatch' },
    }, { sendStatus: value => { code = value; } }, assert.fail);
    return code;
  };
  assert.equal(await send('1', 'wrong-token'), 401);
  assert.equal(await send('unknown'), 400);
  assert.equal(await send('2'), 200);
  assert.equal(await send('Delivered'), 200);
  assert.deepEqual(writes, [['Failed', 'DLT mismatch', 'abc123'], ['Delivered', null, 'abc123']]);
});
