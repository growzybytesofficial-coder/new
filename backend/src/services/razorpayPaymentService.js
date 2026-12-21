import { createHmac, timingSafeEqual } from 'crypto';
import Razorpay from 'razorpay';

export const verifyHmacSignature = (payload, signature, secret) => {
  if (typeof payload !== 'string' || typeof signature !== 'string' || !secret) return false;
  const expected = createHmac('sha256', secret).update(payload).digest('hex');
  const received = Buffer.from(signature, 'hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  return received.length === expectedBuffer.length &&
    timingSafeEqual(received, expectedBuffer);
};

export const getRazorpayClient = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    const error = new Error('Razorpay credentials are not configured on the server.');
    error.statusCode = 503;
    throw error;
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
};

export const getRazorpayConfiguration = () => ({
  configured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
  keyId: process.env.RAZORPAY_KEY_ID || '',
  mode: process.env.RAZORPAY_KEY_ID?.startsWith('rzp_live_') ? 'live' : 'test',
});
