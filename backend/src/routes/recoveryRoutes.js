import express from 'express';
import rateLimit from 'express-rate-limit';
import { body, validationResult } from 'express-validator';
import { randomBytes, randomInt, randomUUID, createHmac, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { query, getPool } from '../config/db.js';
import asyncHandler from '../utils/asyncHandler.js';
import { recoveryPhone, findAccount } from '../services/customerLookup.js';
import { sendSmsOtp, smsOtpEnabled } from '../services/msg91OtpService.js';
import { whatsappEnabled, sendWhatsAppOtp } from '../services/whatsappOtp.js';
import { sendEmail } from '../services/emailService.js';

const router = express.Router();
const minute = 60000;
const mobileMethods = ['whatsapp', 'sms'];
const emailMethods = ['email', 'link'];
const limit = rateLimit({
  windowMs: 15 * minute, max: 25, standardHeaders: true, legacyHeaders: false,
  message: { success: false, message: 'Too many recovery attempts. Try again in 15 minutes.' },
});
const digest = (...values) => createHmac('sha256', process.env.JWT_REFRESH_SECRET)
  .update(JSON.stringify(['customer-recovery', ...values])).digest('hex');
const bind = user => digest(user.id, user.email, user.phone, user.password, user.sessionVersion);
const invalid = res => res.status(400).json({ success: false, message: 'Invalid or expired code or link. Please try again or request a new one.' });
const validId = id => typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id);
const ready = (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (!process.env.JWT_REFRESH_SECRET) return res.status(503).json({ message: 'Password recovery is not configured.' });
  next();
};

async function transaction(work) {
  const db = await getPool().getConnection();
  try {
    await db.beginTransaction();
    const result = await work(db);
    await db.commit();
    return result;
  } catch (error) {
    await db.rollback();
    throw error;
  } finally {
    db.release();
  }
}

async function deliver(method, user, id, secret) {
  if (method === 'whatsapp') return sendWhatsAppOtp(recoveryPhone(user.phone), secret);
  if (method === 'sms') return sendSmsOtp(recoveryPhone(user.phone), secret);
  const text = method === 'link'
    ? 'Open this link within 15 minutes to choose your new password: ' +
      new URL('/#/forgot-password/' + id + '/' + secret, process.env.CLIENT_URL).href
    : 'Your password reset code is ' + secret + '. It expires in 10 minutes.';
  const sent = await sendEmail({
    to: user.email, subject: 'IT SAATHI password reset',
    text: text + '\nDo not share this message. If you did not request it, ignore it.',
  });
  if (!sent?.messageId || sent.messageId === 'console-log-id') throw new Error('Delivery failed');
}


async function reserve(userId, id, method, secret, contact, accountEmail) {
  if (!userId) return null;
  return transaction(async db => {
    const [[user]] = await db.execute('SELECT id, email, phone, password, sessionVersion FROM users WHERE id = ? AND isBlocked = 0 FOR UPDATE', [userId]);
    if (!user || (mobileMethods.includes(method) ? recoveryPhone(user.phone) : user.email.toLowerCase()) !== contact) return null;
    if (accountEmail && user.email.toLowerCase() !== accountEmail) return null;
    const now = Date.now();
    const [[history]] = await db.execute(
      'SELECT COUNT(*) AS total, MAX(CASE WHEN method = ? THEN createdMs END) AS latest FROM password_recoveries WHERE userId = ? AND createdMs > ?',
      [method, userId, now - 60 * minute]
    );
    if (Number(history.total) >= 5 || Number(history.latest) > now - minute) return null;
    await db.execute(
      "INSERT INTO password_recoveries (id,userId,method,binding,secretHash,state,createdMs,expiresMs) VALUES (?,?,?,?,?,'pending',?,?)",
      [id, userId, method, bind(user), digest(id, secret), now, now + (method === 'link' ? 15 : 10) * minute]
    );
    return { email: user.email, phone: user.phone };
  });
}

router.post('/forgot-password', limit, ready,
  body('email').if((value, {req}) => value !== undefined || !mobileMethods.includes(req.body?.method)).isString().bail().trim().isEmail().normalizeEmail(),
  asyncHandler(async (req, res) => {
    const { method = 'link', email, phone } = req.body || {};
    if (![...mobileMethods, ...emailMethods].includes(method) || (emailMethods.includes(method) && typeof email !== 'string') || !validationResult(req).isEmpty()) {
      return res.status(400).json({ message: 'Choose a recovery method and enter your registered contact.' });
    }
    const mobile = mobileMethods.includes(method);
    const accountEmail = mobile ? email : undefined;
    let number;
    if (mobile) {
      try {
        if (typeof phone !== 'string' || !/^\+?[0-9 ()-]{10,22}$/.test(phone)) throw new Error();
        number = recoveryPhone(phone);
      } catch { return res.status(400).json({ message: 'Enter a valid registered mobile number.' }); }
    }
    const env = process.env;
    if ((method === 'whatsapp' && (!whatsappEnabled() ||
        ((!env.WHATSAPP_OTP_PROVIDER || env.WHATSAPP_OTP_PROVIDER === 'aisensy') &&
          !(env.AISENSY_API_KEY?.trim() && env.AISENSY_OTP_CAMPAIGN?.trim())))) ||
        (method === 'sms' && !(smsOtpEnabled() && env.MSG91_AUTH_KEY && env.MSG91_OTP_TEMPLATE_ID)) ||
        ((!mobile || accountEmail) && !(env.EMAIL_ENABLED === 'true' && env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS)) ||
        (method === 'link' && !/^https?:\/\//.test(env.CLIENT_URL || ''))) {
      return res.status(503).json({ message: 'This delivery method is unavailable. Please choose another.' });
    }
    const id = randomUUID();
    const secret = method === 'link' ? randomBytes(32).toString('hex') : String(randomInt(100000, 1000000));
    await query("UPDATE password_recoveries SET state = 'expired', secretHash = NULL WHERE expiresMs <= ? AND secretHash IS NOT NULL", [Date.now()]);
    const userId = await findAccount(email, number);
    // Email selects the account. Require proof of both channels for shared numbers.
    const emailCode = accountEmail ? String(randomInt(100000, 1000000)) : '';
    const requestedAt = Date.now();
    const recipient = await reserve(userId, id, method, secret + emailCode, number || email, accountEmail);
    // Same response even for unregistered, blocked or throttled contacts.
    res.status(202).json({ success: true, requestId: id });
    if (!recipient) {
      console.warn('Recovery skipped', { method, requestId: id, reason: userId ? 'limited or changed' : 'no unique active account' });
      return;
    }
    try {
      await Promise.all([
        deliver(method, recipient, id, secret),
        ...(emailCode ? [deliver('email', recipient, id, emailCode)] : []),
      ]);
      await query(
        `UPDATE password_recoveries SET
          state = IF(id = ?, 'sent', 'revoked'),
          secretHash = IF(id = ?, secretHash, NULL)
         WHERE userId = ? AND method = ? AND (
          (id = ? AND state = 'pending') OR
          (state IN ('sent', 'pending') AND createdMs < ?)
         )`,
        [id, id, userId, method, id, requestedAt]
      );
    } catch {
      console.error('Password recovery delivery or activation failed', { method, requestId: id });
      await query("UPDATE password_recoveries SET state = 'failed', secretHash = NULL WHERE id = ? AND state = 'pending'", [id]);
    }
  }));

router.post('/verify-password-otp', limit, ready, asyncHandler(async (req, res) => {
  const { requestId, otp } = req.body || {};
  if (!validId(requestId) || typeof otp !== 'string' || !/^\d{6}$/.test(otp)) return invalid(res);
  const grant = randomBytes(32).toString('hex');
  const verified = await transaction(async db => {
    const [[row]] = await db.execute(
      "SELECT secretHash, attempts FROM password_recoveries WHERE id = ? AND method <> 'link' AND state = 'sent' AND expiresMs > ? AND attempts < 5 FOR UPDATE",
      [requestId, Date.now()]
    );
    if (!row) return false;
    const emailCode = req.body.emailCode ?? '';
    if (typeof emailCode !== 'string' || (emailCode && !/^\d{6}$/.test(emailCode))) return false;
    if (!timingSafeEqual(Buffer.from(row.secretHash), Buffer.from(digest(requestId, otp + emailCode)))) {
      const locked = row.attempts >= 4;
      await db.execute('UPDATE password_recoveries SET attempts = attempts + 1, state = ?, secretHash = ? WHERE id = ?',
        [locked ? 'locked' : 'sent', locked ? null : row.secretHash, requestId]);
      return false;
    }
    const now = Date.now();
    await db.execute("UPDATE password_recoveries SET state = 'verified', secretHash = ?, verifiedMs = ?, expiresMs = ? WHERE id = ?",
      [digest(requestId, grant), now, now + 5 * minute, requestId]);
    return true;
  });
  if (!verified) return invalid(res);
  res.json({ success: true, grant });
}));

router.post('/reset-password', limit, ready, asyncHandler(async (req, res) => {
  const { requestId, grant, password } = req.body || {};
  if (!validId(requestId) || typeof grant !== 'string' || !/^[a-f0-9]{64}$/.test(grant)) return invalid(res);
  if (typeof password !== 'string' || password.trim().length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ message: 'Use at least 8 characters and no more than 72 UTF-8 bytes.' });
  }
  const hash = digest(requestId, grant);
  const [[entry]] = await query('SELECT userId FROM password_recoveries WHERE id = ? AND secretHash = ? AND expiresMs > ?', [requestId, hash, Date.now()]);
  if (!entry) return invalid(res);
  const passwordHash = await bcrypt.hash(password, 12);
  const changed = await transaction(async db => {
    const [[user]] = await db.execute('SELECT id,email,phone,password,sessionVersion FROM users WHERE id = ? AND isBlocked = 0 FOR UPDATE', [entry.userId]);
    if (!user) return false;
    const now = Date.now();
    const [result] = await db.execute(
      `UPDATE password_recoveries SET state = 'used', usedMs = ?, verifiedMs = COALESCE(verifiedMs, ?), secretHash = NULL
       WHERE id = ? AND userId = ? AND secretHash = ? AND binding = ? AND expiresMs > ?
       AND (state = 'verified' OR (method = 'link' AND state = 'sent'))`,
      [now, now, requestId, user.id, hash, bind(user), now]
    );
    if (!result.affectedRows) return false;
    await db.execute('UPDATE users SET password = ?, sessionVersion = sessionVersion + 1, forcePasswordChange = 0, resetPasswordToken = NULL, resetPasswordExpire = NULL WHERE id = ?', [passwordHash, user.id]);
    await db.execute("UPDATE password_recoveries SET state = 'revoked', secretHash = NULL WHERE userId = ? AND secretHash IS NOT NULL", [user.id]);
    return true;
  });
  if (!changed) return invalid(res);
  res.clearCookie('refreshToken', { path: '/' });
  res.json({ success: true });
}));

export default router;
