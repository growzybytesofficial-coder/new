import { randomInt, randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { sendEmail } from './emailService.js';
const CHALLENGE_TTL_MS = 10 * 60 * 1000;
export const isOtpEnabledForPurpose = (purpose) => (
  purpose === 'admin-login'
    ? process.env.ADMIN_OTP_AUTH_ENABLED === 'true'
    : process.env.OTP_AUTH_ENABLED === 'true'
);
export const isOtpAuthEnabled = () => isOtpEnabledForPurpose('login');

export const normalizeOtpPhone = (value) => {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) digits = `91${digits}`;
  if (digits.length < 11 || digits.length > 15) throw new Error('Enter a valid mobile number with country code.');
  return digits;
};

const getConfig = () => {
  const authKey = process.env.MSG91_AUTH_KEY;
  const templateId = process.env.MSG91_OTP_TEMPLATE_ID;
  if (!authKey || !templateId) throw new Error('MSG91 OTP is not configured. Set MSG91_AUTH_KEY and MSG91_OTP_TEMPLATE_ID.');
  return { authKey, templateId };
};

const sendOtpToBothChannels = async ({ authKey, templateId, mobile, email, otp, purpose }) => {
  if (!isOtpEnabledForPurpose(purpose)) throw new Error('OTP verification is currently disabled.');
  if (process.env.EMAIL_ENABLED !== 'true' ||
    !process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error('Set EMAIL_ENABLED=true and configure SMTP_HOST, SMTP_USER, and SMTP_PASS for email OTP delivery.');
  }
  const url = new URL('https://control.msg91.com/api/v5/otp');
  url.searchParams.set('template_id', templateId);
  url.searchParams.set('mobile', mobile);
  url.searchParams.set('otp_expiry', '10');
  url.searchParams.set('otp_length', '6');
  url.searchParams.set('otp', otp);
  const response = await fetch(url, { method: 'POST', headers: { authkey: authKey, 'content-type': 'application/json' } });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.type === 'error') {
    throw new Error(result.message || 'Could not send OTP. Please try again.');
  }

  const emailResult = await sendEmail({
    to: email,
    subject: 'Your IT SAATHI verification code',
    text: `Your IT SAATHI verification code is ${otp}. It expires in 10 minutes. If you did not request this, please ignore this email.`,
    html: `<p>Your IT SAATHI verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${otp}</p><p>This code expires in 10 minutes. If you did not request this, please ignore this email.</p>`,
  });
  if (emailResult?.disabled) throw new Error('Email OTP is disabled. Set EMAIL_ENABLED=true to deliver OTP by email.');
  if (emailResult?.error) throw new Error(`Could not send OTP email: ${emailResult.error}`);
};

export const beginOtpChallenge = async ({ phone, email, purpose, payload }) => {
  const { authKey, templateId } = getConfig();
  const mobile = normalizeOtpPhone(phone);
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) throw new Error('A valid email address is required for OTP verification.');
  const otp = String(randomInt(100000, 1000000));
  await sendOtpToBothChannels({ authKey, templateId, mobile, email: normalizedEmail, otp, purpose });

  const challengeId = randomUUID();
  const expiresAtMs = Date.now() + CHALLENGE_TTL_MS;
  const otpHash = await bcrypt.hash(otp, 10);
  await query('DELETE FROM otp_challenges WHERE expiresAtMs < ?', [Date.now()]);
  await query(
    'INSERT INTO otp_challenges (id, mobile, email, otpHash, purpose, payload, expiresAtMs) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [challengeId, mobile, normalizedEmail, otpHash, purpose, JSON.stringify(payload), expiresAtMs]
  );
  return { challengeId, mobile: `+${mobile}`, email: normalizedEmail };
};

export const verifyOtpChallenge = async (challengeId, otp, purpose) => {
  if (!/^\d{6}$/.test(String(otp || ''))) return false;
  const id = String(challengeId || '');
  const [rows] = await query(
    'SELECT id, mobile, email, otpHash, purpose, payload, expiresAtMs FROM otp_challenges WHERE id = ? LIMIT 1',
    [id]
  );
  const row = rows[0];
  if (!row || Number(row.expiresAtMs) < Date.now() || row.purpose !== purpose) {
    if (row) await query('DELETE FROM otp_challenges WHERE id = ?', [id]);
    return null;
  }
  const payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload;
  const challenge = { mobile: row.mobile, purpose: row.purpose, payload };
  if (!row.otpHash || !(await bcrypt.compare(String(otp), row.otpHash))) return false;
  await query('DELETE FROM otp_challenges WHERE id = ?', [id]);
  return challenge;
};

export const resendOtpChallenge = async (challengeId, purpose) => {
  const id = String(challengeId || '');
  const [rows] = await query(
    'SELECT id, mobile, email, purpose, expiresAtMs, resendCount, lastResentAtMs FROM otp_challenges WHERE id = ? LIMIT 1',
    [id]
  );
  const challenge = rows[0];
  if (!challenge || challenge.purpose !== purpose || Number(challenge.expiresAtMs) < Date.now()) {
    const error = new Error('OTP request expired. Please sign in again to get a new OTP.');
    error.statusCode = 400;
    throw error;
  }

  const now = Date.now();
  const cooldownMs = 30 * 1000;
  const elapsedMs = challenge.lastResentAtMs == null ? cooldownMs : now - Number(challenge.lastResentAtMs);
  if (elapsedMs < cooldownMs) {
    const waitSeconds = Math.ceil((cooldownMs - elapsedMs) / 1000);
    const error = new Error(`Please wait ${waitSeconds} seconds before requesting another OTP.`);
    error.statusCode = 429;
    throw error;
  }
  if (Number(challenge.resendCount) >= 2) {
    const error = new Error('Resend limit reached. Please sign in again to request a new OTP.');
    error.statusCode = 429;
    throw error;
  }

  const [reservation] = await query(
    `UPDATE otp_challenges
     SET resendCount = resendCount + 1, lastResentAtMs = ?
     WHERE id = ? AND purpose = ? AND expiresAtMs >= ? AND resendCount < 2
       AND (lastResentAtMs IS NULL OR lastResentAtMs <= ?)`,
    [now, id, purpose, now, now - cooldownMs]
  );
  if (reservation.affectedRows !== 1) {
    const error = new Error('Please wait before requesting another OTP, or sign in again to start a new request.');
    error.statusCode = 429;
    throw error;
  }

  const { authKey, templateId } = getConfig();
  const otp = String(randomInt(100000, 1000000));
  await sendOtpToBothChannels({
    authKey,
    templateId,
    mobile: challenge.mobile,
    email: challenge.email,
    otp,
    purpose,
  });
  const otpHash = await bcrypt.hash(otp, 10);
  await query('UPDATE otp_challenges SET otpHash = ? WHERE id = ?', [otpHash, id]);
  return { message: `A new OTP has been sent to ${challenge.mobile} and ${challenge.email}.` };
};
