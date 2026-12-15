import { randomUUID } from 'node:crypto';

const challenges = new Map();
const CHALLENGE_TTL_MS = 10 * 60 * 1000;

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

export const beginOtpChallenge = async ({ phone, purpose, payload }) => {
  const { authKey, templateId } = getConfig();
  const mobile = normalizeOtpPhone(phone);
  const url = new URL('https://control.msg91.com/api/v5/otp');
  url.searchParams.set('template_id', templateId);
  url.searchParams.set('mobile', mobile);
  url.searchParams.set('otp_expiry', '10');
  url.searchParams.set('otp_length', '6');
  const response = await fetch(url, { method: 'POST', headers: { authkey: authKey, 'content-type': 'application/json' } });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.type === 'error') {
    throw new Error(result.message || 'Could not send OTP. Please try again.');
  }

  for (const [id, challenge] of challenges) {
    if (challenge.expiresAt < Date.now()) challenges.delete(id);
  }
  if (challenges.size >= 5000) throw new Error('OTP service is busy. Please try again shortly.');
  const challengeId = randomUUID();
  challenges.set(challengeId, { mobile, purpose, payload, expiresAt: Date.now() + CHALLENGE_TTL_MS });
  return { challengeId, mobile: `+${mobile}` };
};

export const verifyOtpChallenge = async (challengeId, otp, purpose) => {
  if (!/^\d{6}$/.test(String(otp || ''))) return false;
  const challenge = challenges.get(String(challengeId || ''));
  if (!challenge || challenge.expiresAt < Date.now() || challenge.purpose !== purpose) {
    challenges.delete(String(challengeId || ''));
    return null;
  }
  const { authKey } = getConfig();
  const url = new URL('https://control.msg91.com/api/v5/otp/verify');
  url.searchParams.set('otp', String(otp || ''));
  url.searchParams.set('mobile', challenge.mobile);
  const response = await fetch(url, { method: 'GET', headers: { authkey: authKey } });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.type !== 'success') return false;
  challenges.delete(String(challengeId));
  return challenge;
};
