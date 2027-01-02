import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isOtpAuthEnabled,
  isOtpEnabledForPurpose,
  normalizeOtpPhone, verifyOtpChallenge, sendSmsOtp,
} from './msg91OtpService.js';

test('OTP feature flag is read after environment configuration loads', () => {
  const previous = process.env.OTP_AUTH_ENABLED;
  const previousAdmin = process.env.ADMIN_OTP_AUTH_ENABLED;
  try {
    process.env.OTP_AUTH_ENABLED = 'true';
    assert.equal(isOtpAuthEnabled(), true);
    assert.equal(isOtpEnabledForPurpose('admin-login'), false);
    process.env.OTP_AUTH_ENABLED = 'false';
    assert.equal(isOtpAuthEnabled(), false);
    assert.equal(isOtpEnabledForPurpose('register'), true);
    process.env.ADMIN_OTP_AUTH_ENABLED = 'true';
    assert.equal(isOtpEnabledForPurpose('admin-login'), true);
  } finally {
    if (previous === undefined) delete process.env.OTP_AUTH_ENABLED;
    else process.env.OTP_AUTH_ENABLED = previous;
    if (previousAdmin === undefined) delete process.env.ADMIN_OTP_AUTH_ENABLED;
    else process.env.ADMIN_OTP_AUTH_ENABLED = previousAdmin;
  }
});

test('Indian mobile numbers are normalized for MSG91', () => {
  assert.equal(normalizeOtpPhone('80060 33345'), '918006033345');
  assert.equal(normalizeOtpPhone('+91 80060 33345'), '918006033345');
  assert.throws(() => normalizeOtpPhone('1234'), /valid mobile number/);
});

function setSmsEnabled(t, enabled) {
  const old = process.env.MSG91_OTP_ENABLED;
  process.env.MSG91_OTP_ENABLED = String(enabled);
  t.after(() => {
    if (old === undefined) delete process.env.MSG91_OTP_ENABLED;
    else process.env.MSG91_OTP_ENABLED = old;
  });
}

test('disabled MSG91 cannot send even with explicit credentials', async t => {
  setSmsEnabled(t, false);
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ type: 'success' }));
  await assert.rejects(sendSmsOtp('919000000000', '123456', { authKey: 'mock', templateId: 'mock' }), { statusCode: 503 });
  assert.equal(request.mock.callCount(), 0);
  assert.equal(await verifyOtpChallenge('id', '12345', 'register'), false);
});

test('MSG91 sends the generated code and records the provider request ID', async t => {
  setSmsEnabled(t, true);
  const config = { authKey: 'test-key', templateId: 'test-template' };
  const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.origin, 'https://control.msg91.com');
    assert.equal(url.searchParams.get('mobile'), '919000000000');
    assert.equal(url.searchParams.get('template_id'), config.templateId);
    assert.equal(url.searchParams.get('otp'), '123456');
    assert.deepEqual(JSON.parse(options.body), { OTP: '123456' });
    assert.equal(url.searchParams.has('authkey'), false);
    assert.equal(options.headers.authkey, config.authKey);
    return Response.json({type: 'success', request_id: 'test-id'});
  });
  assert.equal(await sendSmsOtp('919000000000', '123456', config), 'test-id');
  mock.mock.mockImplementation(async () => Response.json({ type: 'error' }));
  await assert.rejects(sendSmsOtp('919000000000', '123456', config), { statusCode: 503 });
  mock.mock.mockImplementation(async () => new Response('invalid'));
  await assert.rejects(sendSmsOtp('919000000000', '123456', config), { statusCode: 503 });
});
