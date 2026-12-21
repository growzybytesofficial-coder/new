import { createHmac } from 'crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyHmacSignature } from './razorpayPaymentService.js';

test('checkout signature verifies only the exact signed payload', () => {
  const secret = 'test-secret';
  const payload = 'order_123|pay_456';
  const signature = createHmac('sha256', secret).update(payload).digest('hex');

  assert.equal(verifyHmacSignature(payload, signature, secret), true);
  assert.equal(verifyHmacSignature('order_123|pay_789', signature, secret), false);
  assert.equal(verifyHmacSignature(payload, `${signature}00`, secret), false);
  assert.equal(verifyHmacSignature(payload, signature, ''), false);
});
