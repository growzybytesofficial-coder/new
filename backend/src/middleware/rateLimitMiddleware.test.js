import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { getAdminAuthRateLimitKey, getApiRateLimitKey } from './rateLimitMiddleware.js';

const accessSecret = 'rate-limit-access-secret';
const refreshSecret = 'rate-limit-refresh-secret';
const previousAccessSecret = process.env.JWT_ACCESS_SECRET;
const previousRefreshSecret = process.env.JWT_REFRESH_SECRET;
process.env.JWT_ACCESS_SECRET = accessSecret;
process.env.JWT_REFRESH_SECRET = refreshSecret;

after(() => {
  if (previousAccessSecret === undefined) delete process.env.JWT_ACCESS_SECRET;
  else process.env.JWT_ACCESS_SECRET = previousAccessSecret;
  if (previousRefreshSecret === undefined) delete process.env.JWT_REFRESH_SECRET;
  else process.env.JWT_REFRESH_SECRET = previousRefreshSecret;
});

const createRequest = (overrides = {}) => ({
  headers: {},
  cookies: {},
  body: {},
  ip: '203.0.113.10',
  originalUrl: '/api/orders',
  ...overrides,
});

test('API rate-limit identity is per admin and stable across access-token refresh', () => {
  const accessToken = jwt.sign({ id: 'staff-1', tokenType: 'admin' }, accessSecret);
  const refreshToken = jwt.sign({ id: 'staff-1', tokenType: 'admin' }, refreshSecret);
  const otherStaffToken = jwt.sign({ id: 'staff-2', tokenType: 'admin' }, accessSecret);

  const accessKey = getApiRateLimitKey(createRequest({
    headers: { authorization: `Bearer ${accessToken}` },
  }));
  const refreshKey = getApiRateLimitKey(createRequest({
    originalUrl: '/api/auth/admin-refresh',
    cookies: { adminRefreshToken: refreshToken },
  }));
  const otherStaffKey = getApiRateLimitKey(createRequest({
    headers: { authorization: `Bearer ${otherStaffToken}` },
  }));

  assert.equal(accessKey, refreshKey);
  assert.notEqual(accessKey, otherStaffKey);
});

test('invalid or customer tokens remain rate-limited by IP', () => {
  const customerToken = jwt.sign({ id: 'customer-1', tokenType: 'customer' }, accessSecret);
  const invalidToken = jwt.sign({ id: 'staff-1', tokenType: 'admin' }, 'wrong-secret');

  const customerKey = getApiRateLimitKey(createRequest({
    headers: { authorization: `Bearer ${customerToken}` },
  }));
  const invalidKey = getApiRateLimitKey(createRequest({
    headers: { authorization: `Bearer ${invalidToken}` },
  }));

  assert.equal(customerKey, invalidKey);
  assert.match(customerKey, /^ip:/);
});

test('admin sign-in attempts are isolated by staff email', () => {
  const firstKey = getAdminAuthRateLimitKey(createRequest({
    originalUrl: '/api/auth/admin-login',
    body: { email: ' Staff@Example.com ' },
  }));
  const sameAccountKey = getAdminAuthRateLimitKey(createRequest({
    originalUrl: '/api/auth/admin-login',
    body: { email: 'staff@example.com' },
  }));
  const otherAccountKey = getAdminAuthRateLimitKey(createRequest({
    originalUrl: '/api/auth/admin-login',
    body: { email: 'other@example.com' },
  }));

  assert.equal(firstKey, sameAccountKey);
  assert.notEqual(firstKey, otherAccountKey);
});

test('shared IP allows independent login and verification with capped retries', async t => {
  const { default: express } = await import('express');
  const { loginOtpLimiter, verifyOtpLimiter } = await import('./rateLimitMiddleware.js');
  const app = express();
  app.use(express.json());
  app.post(['/login', '/request-login-otp'], loginOtpLimiter, (_, res) => res.sendStatus(200));
  app.post('/verify', verifyOtpLimiter, (_, res) => res.sendStatus(200));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await new Promise(resolve => server.once('listening', resolve));
  const send = (path, body) => fetch('http://127.0.0.1:' + server.address().port + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  for (let i = 0; i < 10; i++) {
    assert.equal((await send('/request-login-otp', { identifier: 'A@example.com' })).status, 200);
  }
  const limited = await send('/login', { email: ' a@example.com ' });
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get('retry-after')) > 0);
  assert.equal((await send('/login', { email: 'b@example.com' })).status, 200);
  for (let i = 0; i < 10; i++) {
    assert.equal((await send('/verify', { challengeId: 'first' })).status, 200);
  }
  assert.equal((await send('/verify', { challengeId: 'first' })).status, 429);
  assert.equal((await send('/verify', { challengeId: 'second' })).status, 200);
  for (let i = 0; i < 48; i++) {
    assert.equal((await send('/login', { email: i + '@example.com' })).status, 200);
  }
  assert.equal((await send('/login', { email: 'last@example.com' })).status, 429);
});
