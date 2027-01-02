import { createHash } from 'crypto';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { recoveryPhone } from '../services/customerLookup.js';

const apiWindowMs = 15 * 60 * 1000;
const accessTokenSecret = () => process.env.JWT_ACCESS_SECRET || 'fallback_access_secret_1234567890';
const refreshTokenSecret = () => process.env.JWT_REFRESH_SECRET || 'fallback_refresh_secret_1234567890';
const hashRateLimitIdentity = (identity) => createHash('sha256').update(String(identity).trim().toLowerCase()).digest('hex');

const adminIdentityFromToken = (token, secret) => {
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, secret);
    return decoded.tokenType === 'admin' && decoded.id ? String(decoded.id) : null;
  } catch {
    return null;
  }
};

const requestAdminIdentity = (req) => {
  const authorization = String(req.headers.authorization || '');
  const accessToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  const adminId = adminIdentityFromToken(accessToken, accessTokenSecret()) ||
    adminIdentityFromToken(req.cookies?.adminRefreshToken, refreshTokenSecret());
  if (adminId) return `admin:${hashRateLimitIdentity(adminId)}`;

  const path = String(req.originalUrl || req.url || '').split('?')[0];
  if (path.endsWith('/admin-login') && req.body?.email) {
    return `admin-login:${hashRateLimitIdentity(req.body.email)}`;
  }
  if (
    (path.endsWith('/verify-admin-login-otp') ||
      (path.endsWith('/resend-otp') && req.body?.purpose === 'admin-login')) &&
    req.body?.challengeId
  ) {
    return `admin-otp:${hashRateLimitIdentity(req.body.challengeId)}`;
  }
  return null;
};

export const getApiRateLimitKey = (req) => {
  const identity = requestAdminIdentity(req);
  return identity || `ip:${req.ip}`;
};

export const getAdminAuthRateLimitKey = (req) => {
  const path = String(req.originalUrl || req.url || '').split('?')[0];
  if (path.endsWith('/admin-login') && req.body?.email) {
    return `admin-login:${hashRateLimitIdentity(req.body.email)}`;
  }
  if (req.body?.challengeId) {
    return `admin-otp:${hashRateLimitIdentity(req.body.challengeId)}`;
  }
  return `ip:${req.ip}`;
};

// Keep catalog reads from consuming the separate write-request allowance.
export const apiReadLimiter = rateLimit({
  windowMs: apiWindowMs,
  max: 3000,
  keyGenerator: getApiRateLimitKey,
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: {
    success: false,
    message: 'Too many requests from this account or network. Please try again later.',
  },
});

export const apiWriteLimiter = rateLimit({
  windowMs: apiWindowMs,
  max: 300,
  keyGenerator: getApiRateLimitKey,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this account or network. Please try again later.',
  },
});

export const adminAuthLimiter = rateLimit({
  windowMs: apiWindowMs,
  max: 10,
  keyGenerator: getAdminAuthRateLimitKey,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many sign-in or verification attempts for this staff account. Please try again later.',
  },
});

export const otpResendLimiter = rateLimit({
  windowMs: apiWindowMs,
  max: 10,
  keyGenerator: (req) => {
    if (req.body?.purpose === 'admin-login' && req.body?.challengeId) {
      return `admin-otp:${hashRateLimitIdentity(req.body.challengeId)}`;
    }
    return `ip:${req.ip}`;
  },
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many OTP resend attempts. Please try again later.',
  },
});

// Separate OTP delivery from verification so the last allowed send can still be verified.
const customerLimit = (max, scope, keyGenerator) => rateLimit({
  windowMs: apiWindowMs,
  max,
  ...(keyGenerator && { keyGenerator }),
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    const seconds = Math.max(1, Math.ceil((req.rateLimit.resetTime.getTime() - Date.now()) / 1000));
    const minutes = Math.ceil(seconds / 60);
    res.set('Retry-After', String(seconds)).status(429).json({
      success: false, retryAfter: seconds,
      message: `Too many attempts for this ${scope}. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
    });
  },
});

const loginContactKey = req => {
  const value = req.body?.identifier || req.body?.email || req.body?.phone;
  const input = typeof value === 'string' ? value.trim() : '';
  if (!input || input.length > 254) return `invalid:${req.ip}`;
  if (input.includes('@')) return `email:${hashRateLimitIdentity(input)}`;
  try {
    return `phone:${hashRateLimitIdentity(recoveryPhone(input))}`;
  } catch {
    return `invalid:${req.ip}`;
  }
};

export const loginOtpLimiter = [
  customerLimit(60, 'network'),
  customerLimit(10, 'email or mobile number', loginContactKey),
];
export const verifyOtpLimiter = [
  customerLimit(60, 'network'),
  customerLimit(10, 'verification code', req => req.body?.challengeId
    ? `otp:${hashRateLimitIdentity(req.body.challengeId)}` : `invalid:${req.ip}`),
];
export const gstLookupLimiter = customerLimit(10, 'network');
export const authLimiter = customerLimit(10, 'network');

// Public Inquiry submission limiter
export const inquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 contact submissions per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many inquiries submitted, please wait before submitting another',
  },
});
