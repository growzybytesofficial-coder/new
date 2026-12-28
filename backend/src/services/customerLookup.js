import { query } from '../config/db.js';
import { normalizeOtpPhone } from './msg91OtpService.js';

export function recoveryPhone(value) {
  const digits = String(value || '').replace(/\D/g, '').replace(/^00/, '');
  const number = normalizeOtpPhone(digits);
  if (number.startsWith('91') && !/^91[6-9]\d{9}$/.test(number)) {
    throw new Error('Invalid Indian mobile number');
  }
  return number;
}

export async function findAccount(email, phone) {
  if (email) {
    const [rows] = await query('SELECT id FROM users WHERE email = ? AND isBlocked = 0 LIMIT 1', [email]);
    return rows[0]?.id;
  }
  // Compare normalized registered numbers. Never choose between duplicate accounts.
  const [rows] = await query("SELECT id, phone FROM users WHERE phone IS NOT NULL AND isBlocked = 0 AND REGEXP_REPLACE(phone, '[^0-9]', '') LIKE ?", ['%' + phone.slice(-10)]);
  const matches = rows.filter(row => {
    try { return recoveryPhone(row.phone) === phone; } catch { return false; }
  });
  return matches.length === 1 ? matches[0].id : null;
}
