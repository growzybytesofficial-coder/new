import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isOtpAuthEnabled,
  isOtpEnabledForPurpose,
  normalizeOtpPhone,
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
