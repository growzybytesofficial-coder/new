import { randomInt, randomUUID } from 'node:crypto';
import { sendWhatsAppOtp, whatsappEnabled, whatsappProvider } from './whatsappOtp.js';
import bcrypt from 'bcryptjs';
import { query, getPool } from '../config/db.js';
import { sendEmail } from './emailService.js';
const CHALLENGE_TTL_MS = 10 * 60 * 1000;
export const isOtpEnabledForPurpose = (purpose) => (
  purpose === 'register' || (purpose === 'admin-login'
    ? process.env.ADMIN_OTP_AUTH_ENABLED === 'true'
    : process.env.OTP_AUTH_ENABLED === 'true')
);
export const isOtpAuthEnabled = () => isOtpEnabledForPurpose('login');

export const normalizeOtpPhone = (value) => {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) digits = `91${digits}`;
  if (digits.length < 11 || digits.length > 15) throw new Error('Enter a valid mobile number with country code.');
  return digits;
};

export const smsOtpEnabled = () => process.env.MSG91_OTP_ENABLED === 'true';
const getConfig = () => {
  const authKey = process.env.MSG91_AUTH_KEY?.trim();
  const templateId = process.env.MSG91_OTP_TEMPLATE_ID?.trim();
  if (!authKey || !templateId) throw Object.assign(new Error('SMS OTP is not configured on the server.'), { statusCode: 503 });
  return { authKey, templateId };
};

export const sendSmsOtp = async (mobile, otp, { authKey, templateId } = getConfig()) => {
  if (!smsOtpEnabled()) throw Object.assign(new Error('SMS OTP is disabled.'), { statusCode: 503 });
  const url = new URL('https://control.msg91.com/api/v5/otp');
  url.searchParams.set('template_id', templateId);
  url.searchParams.set('mobile', mobile);
  url.searchParams.set('otp_expiry', '10');
  url.searchParams.set('otp_length', '6');
  url.searchParams.set('otp', otp);
  const response = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
    headers: { authkey: authKey, 'content-type': 'application/json' },
    body: JSON.stringify({ OTP: String(otp) }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result?.type !== 'success') {
    throw Object.assign(new Error('SMS OTP could not be sent. Please try again.'), { statusCode: 503 });
  }
  return result.request_id || null;
};

const sendOtpToBothChannels = async ({ authKey, templateId, mobile, email, otp, purpose }) => {
  if (!isOtpEnabledForPurpose(purpose)) throw new Error('OTP verification is currently disabled.');
  if (process.env.EMAIL_ENABLED !== 'true' ||
    !process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error('Set EMAIL_ENABLED=true and configure SMTP_HOST, SMTP_USER, and SMTP_PASS for email OTP delivery.');
  }
  await sendSmsOtp(mobile, otp, { authKey, templateId });
  await sendEmailCode(email, otp);
};

const sendEmailCode = async (email, otp) => {

  const emailResult = await sendEmail({
    to: email,
    subject: 'Your IT SAATHI verification code',
    text: `Your IT SAATHI verification code is ${otp}. It expires in 10 minutes. If you did not request this, please ignore this email.`,
    html: `<p>Your IT SAATHI verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${otp}</p><p>This code expires in 10 minutes. If you did not request this, please ignore this email.</p>`,
  });
  if (!emailResult?.accepted?.length) throw Object.assign(new Error('Could not send email code. Please try again.'), { statusCode: 503 });
};

const dispatchOtp = async ({ mobile, email, otp, purpose, method }, resent = false) => {
  if (!isOtpEnabledForPurpose(purpose)) throw new Error('OTP verification is currently disabled.');
  const useSms = smsOtpEnabled();
  if (!useSms && method !== 'email' && !whatsappEnabled()) {
    throw Object.assign(new Error('Mobile OTP is unavailable.'), { statusCode: 503 });
  }
  if (purpose === 'admin-login') {
    if (useSms) await sendOtpToBothChannels({ ...getConfig(), mobile, email, otp, purpose });
    else {
      await sendWhatsAppOtp(mobile, otp);
      await sendEmailCode(email, otp);
    }
    return { activityId: null };
  }
  const channel = purpose === 'login' && method === 'email' ? 'Email' : useSms ? 'SMS' : 'WhatsApp';
  const smsConfig = channel === 'SMS' ? getConfig() : null;
  const auditChannel = smsConfig ? 'SMS (MSG91)' : channel === 'WhatsApp' && whatsappProvider() === 'aisensy' ? 'WhatsApp (AiSensy)' : channel;
  const now = Date.now();
  await query('DELETE FROM customer_otp_activity WHERE createdMs < ?', [now - 30 * 86400000]);
  const [entry] = await query(
    'INSERT INTO customer_otp_activity (email,lastFour,purpose,channel,status,resent,createdMs) VALUES (?,?,?,?,?,?,?)',
    [email, mobile.slice(-4), purpose, auditChannel, 'Pending', resent, now]
  );
  let status = 'Failed';
  let messageId;
  try {
    if (smsConfig) messageId = await sendSmsOtp(mobile, otp, smsConfig);
    else if (channel === 'WhatsApp') messageId = await sendWhatsAppOtp(mobile, otp);
    else await sendEmailCode(email, otp);
    status = 'Accepted';
    return { channel, activityId: entry.insertId };
  } finally {
    await query('UPDATE customer_otp_activity SET status = ?, providerMessageId = ? WHERE id = ?', [status, messageId ?? null, entry.insertId]);
  }
};

const generateOtp = () => String(randomInt(100000, 1000000));

export const beginOtpChallenge = async ({ phone, email, purpose, payload }) => {
  const method = purpose === 'login' ? payload?.method : undefined;
  const mobile = method === 'email' ? '' : normalizeOtpPhone(phone);
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) throw new Error('A valid email address is required for OTP verification.');
  const otp = generateOtp();
  const { channel, activityId } = await dispatchOtp({ mobile, email: normalizedEmail, otp, purpose, method });

  const challengeId = randomUUID();
  const expiresAtMs = Date.now() + CHALLENGE_TTL_MS;
  const otpHash = await bcrypt.hash(String(otp), 10);
  await query('DELETE FROM otp_challenges WHERE expiresAtMs < ?', [Date.now()]);
  await query(
    'INSERT INTO otp_challenges (id, mobile, email, otpHash, purpose, payload, expiresAtMs, activityId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [challengeId, mobile, normalizedEmail, otpHash, purpose, JSON.stringify(payload), expiresAtMs, activityId]
  );
  if (activityId) await query('UPDATE customer_otp_activity SET expiresAtMs = ? WHERE id = ?', [expiresAtMs, activityId]);
  return { challengeId, channel, mobile: `+${mobile}`, email: normalizedEmail };
};

export const verifyOtpChallenge = async (challengeId, otp, purpose) => {
  if (!/^\d{6}$/.test(String(otp || ''))) return false;
  const id = String(challengeId || '');
  const [rows] = await query(
    'SELECT id, mobile, email, otpHash, purpose, payload, expiresAtMs, activityId FROM otp_challenges WHERE id = ? LIMIT 1',
    [id]
  );
  const row = rows[0];
  if (!row || Number(row.expiresAtMs) < Date.now() || row.purpose !== purpose) {
    if (row && Number(row.expiresAtMs) < Date.now()) await query('DELETE FROM otp_challenges WHERE id = ?', [id]);
    return null;
  }
  const payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload;
  const challenge = { mobile: row.mobile, purpose: row.purpose, payload };
  if (!row.otpHash || !(await bcrypt.compare(String(otp), row.otpHash))) return false;
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const now = Date.now();
    const [deleted] = await connection.execute(
      'DELETE FROM otp_challenges WHERE id = ? AND otpHash = ? AND expiresAtMs > ?', [id, row.otpHash, now]
    );
    if (deleted.affectedRows && row.activityId) {
      await connection.execute('UPDATE customer_otp_activity SET verifiedMs = ? WHERE id = ?', [now, row.activityId]);
    }
    await connection.commit();
    return deleted.affectedRows ? challenge : null;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const resendOtpChallenge = async (challengeId, purpose, expectedActivity = null) => {
  const id = String(challengeId || '');
  const [rows] = await query(
    'SELECT id, mobile, email, purpose, payload, expiresAtMs, resendCount, lastResentAtMs, activityId FROM otp_challenges WHERE id = ? LIMIT 1',
    [id]
  );
  const challenge = rows[0];
  if (!challenge || challenge.purpose !== purpose || (expectedActivity && String(challenge.activityId) !== String(expectedActivity)) || Number(challenge.expiresAtMs) <= Date.now()) {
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
     WHERE id = ? AND purpose = ? AND expiresAtMs >= ? AND resendCount < 2 AND activityId <=> ?
       AND (lastResentAtMs IS NULL OR lastResentAtMs <= ?)`,
    [now, id, purpose, now, challenge.activityId, now - cooldownMs]
  );
  if (reservation.affectedRows !== 1) {
    const error = new Error('Please wait before requesting another OTP, or sign in again to start a new request.');
    error.statusCode = 429;
    throw error;
  }

  const otp = generateOtp();
  const payload = typeof challenge.payload === 'string' ? JSON.parse(challenge.payload) : challenge.payload;
  const { channel, activityId } = await dispatchOtp({
    method: purpose === 'login' ? payload?.method : undefined,
    mobile: challenge.mobile,
    email: challenge.email,
    otp,
    purpose,
  }, true);
  const otpHash = await bcrypt.hash(String(otp), 10);
  const [updated] = await query(
    'UPDATE otp_challenges SET otpHash = ?, activityId = ? WHERE id = ? AND lastResentAtMs = ? AND expiresAtMs > ?',
    [otpHash, activityId, id, now, Date.now()]
  );
  if (!updated.affectedRows) throw Object.assign(new Error('This OTP request has ended.'), { statusCode: 409 });
  if (activityId) await query('UPDATE customer_otp_activity SET expiresAtMs = ? WHERE id = ?', [challenge.expiresAtMs, activityId]);
  return { channel, message: `A new OTP was requested via ${channel || 'SMS and email'}.` };
};
