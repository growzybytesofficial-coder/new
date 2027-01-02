import { timingSafeEqual } from 'node:crypto';
import { query } from '../config/db.js';
import { isOtpEnabledForPurpose, resendOtpChallenge, smsOtpEnabled } from './msg91OtpService.js';
import { whatsappEnabled } from './whatsappOtp.js';

export function describeAttempt(row, now) {
  const { active, resendCount, lastResentAtMs, ...item } = row;
  const expires = Number(row.expiresAtMs);
  const retryAt = Number(lastResentAtMs ?? row.createdMs) + 30000;
  let verification = 'Unavailable';
  if (row.verifiedMs) verification = 'Verified';
  else if (expires && !active) verification = 'Replaced';
  else if (expires) verification = 'Awaiting code';
  if (expires && !row.verifiedMs && expires <= now) verification = 'Expired';
  return {
    ...item, verification, retryAt,
    remaining: active && expires > now && !row.verifiedMs && isOtpEnabledForPurpose(row.purpose)
      ? Math.max(0, 2 - Number(resendCount)) : 0,
  };
}

export async function listActivity(req, res, next) {
  try {
    const [rows] = await query(
      `SELECT a.id,a.email,a.lastFour,a.purpose,a.channel,a.status,a.failureReason,a.resent,a.createdMs,
              a.expiresAtMs,a.verifiedMs,c.activityId AS active,c.resendCount,c.lastResentAtMs
       FROM customer_otp_activity a LEFT JOIN otp_challenges c ON c.activityId = a.id
       WHERE a.createdMs >= ? ORDER BY a.id DESC LIMIT 100`,
      [Date.now() - 30 * 86400000]
    );
    const now = Date.now();
    res.set('Cache-Control', 'no-store').json({
      items: rows.map(row => describeAttempt(row, now)), now, whatsapp: whatsappEnabled(),
      sms: smsOtpEnabled(),
      receiptsEnabled: Boolean(smsOtpEnabled() ? process.env.MSG91_WEBHOOK_SECRET : process.env.AISENSY_RECEIPT_SECRET),
    });
  } catch (error) { next(error); }
}

export async function resendActivity(req, res, next) {
  try {
    const id = req.params.id;
    if (!/^\d{1,20}$/.test(id)) return res.sendStatus(400);
    const [rows] = await query(
      `SELECT c.id,c.purpose,a.createdMs FROM otp_challenges c
       JOIN customer_otp_activity a ON a.id = c.activityId AND a.purpose = c.purpose
       WHERE a.id = ? AND c.purpose IN ('login','register') AND c.expiresAtMs > ?`,
      [id, Date.now()]
    );
    const row = rows[0];
    if (!row || !isOtpEnabledForPurpose(row.purpose)) {
      return res.status(409).json({ message: 'This request is no longer active.' });
    }
    if (Date.now() < Number(row.createdMs) + 30000) {
      return res.status(429).json({ message: 'Wait 30 seconds before resending.' });
    }
    const result = await resendOtpChallenge(row.id, row.purpose, id);
    res.json({ success: true, message: result.message });
  } catch (error) {
    if ([400,409,429].includes(error.statusCode)) return res.status(error.statusCode).json({ message: error.message });
    next(error);
  }
}

export function msg91Webhook(run = query) {
  return async (req, res, next) => {
    const secret = process.env.MSG91_WEBHOOK_SECRET;
    if (!secret) return res.sendStatus(404);
    const expected = Buffer.from(secret);
    const supplied = Buffer.from(req.get('X-MSG91-Secret') || '');
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return res.sendStatus(401);
    const { requestId, status, failureReason } = req.body || {};
    const states = new Map([['1','Delivered'], ['delivered','Delivered'], ['2','Failed'], ['failed','Failed']]);
    const state = states.get(String(status).trim().toLowerCase());
    if (!state || typeof requestId !== 'string' || !/^[\w-]{1,255}$/.test(requestId)) return res.sendStatus(400);
    const reason = state === 'Failed' && typeof failureReason === 'string'
      ? failureReason.trim().slice(0, 255) || null : null;
    try {
      await run(
        `UPDATE customer_otp_activity SET status = ?, failureReason = ?
         WHERE channel = 'SMS (MSG91)' AND BINARY providerMessageId = ?
         AND status IN ('Accepted','Sent','Failed')`,
        [state, reason, requestId]
      );
      res.sendStatus(200);
    } catch (error) { next(error); }
  };
}

// A trusted server-side adapter forwards provider receipts, never message content.
export async function recordReceipt(req, res, next) {
  const secret = process.env.AISENSY_RECEIPT_SECRET;
  if (!secret) return res.sendStatus(404);
  const expected = Buffer.from('Bearer ' + secret);
  const supplied = Buffer.from(req.get('authorization') || '');
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return res.sendStatus(401);
  const { submitted_message_id: id, status } = req.body || {};
  const states = new Map([['sent','Sent'], ['delivered','Delivered'], ['read','Delivered'], ['failed','Failed']]);
  const state = states.get(String(status).toLowerCase());
  if (!state || typeof id !== 'string' || !id.trim() || id.length > 255) return res.sendStatus(400);
  try {
    await query(
      `UPDATE customer_otp_activity SET status = ?
       WHERE channel IN ('WhatsApp (AiSensy)', 'AiSensy + email') AND BINARY providerMessageId = ?
       AND (status IN ('Accepted','Sent') OR (status = 'Failed' AND ? = 'Delivered'))`,
      [state, id, state]
    );
    res.sendStatus(204);
  } catch (error) { next(error); }
}
