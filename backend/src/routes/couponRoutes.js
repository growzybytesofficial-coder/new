import express from 'express';
import { query } from '../config/db.js';

const router = express.Router();

router.post('/validate', async (req, res) => {
  const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
  const purchaseAmount = Number(
    req.body?.cartTotal ?? req.body?.subtotal ?? req.body?.purchaseAmount ?? req.body?.amount
  );
  if (!code || code.length > 128 || !Number.isFinite(purchaseAmount) || purchaseAmount < 0) {
    return res.status(400).json({
      success: false,
      valid: false,
      message: 'Provide a coupon code and a non-negative cartTotal',
    });
  }

  try {
    const [rows] = await query('SELECT state FROM admin_state WHERE id = 1 LIMIT 1');
    if (!rows.length) {
      return res.status(200).json({ success: true, valid: false, message: 'Coupon not found' });
    }

    const state = typeof rows[0].state === 'string' ? JSON.parse(rows[0].state) : rows[0].state;
    const coupons = Array.isArray(state?.coupons) ? state.coupons : [];
    const coupon = coupons.find((item) => (
      String(item?.code || '').trim().toUpperCase() === code
    ));
    if (!coupon) {
      return res.status(200).json({ success: true, valid: false, message: 'Coupon not found' });
    }
    if (String(coupon.status || '').toLowerCase() !== 'active') {
      return res.status(200).json({ success: true, valid: false, message: 'Coupon is inactive' });
    }

    const minPurchase = Number(coupon.minPurchase || 0);
    const maxUsage = coupon.maxUsage === undefined || coupon.maxUsage === null || coupon.maxUsage === ''
      ? null
      : Number(coupon.maxUsage);
    const usageCount = Number(coupon.usageCount || 0);
    const discountAmount = Number(coupon.discountAmount);
    const discountType = String(coupon.discountType || '').toLowerCase();
    if (!Number.isFinite(minPurchase) || minPurchase < 0 ||
      (maxUsage !== null && (!Number.isInteger(maxUsage) || maxUsage < 0)) ||
      !Number.isInteger(usageCount) || usageCount < 0 ||
      !Number.isFinite(discountAmount) || discountAmount <= 0 ||
      !['percentage', 'flat'].includes(discountType)) {
      return res.status(200).json({ success: true, valid: false, message: 'Coupon configuration is invalid' });
    }
    if (purchaseAmount < minPurchase) {
      return res.status(200).json({
        success: true,
        valid: false,
        message: `Minimum purchase of ${minPurchase} is required`,
        minPurchase,
      });
    }
    if (maxUsage !== null && usageCount >= maxUsage) {
      return res.status(200).json({ success: true, valid: false, message: 'Coupon usage limit has been reached' });
    }

    const result = {
      code: String(coupon.code).trim().toUpperCase(),
      discountType,
      discountAmount,
      minPurchase,
      maxUsage,
      usageCount,
      status: coupon.status,
    };
    return res.status(200).json({
      success: true,
      valid: true,
      coupon: result,
      discountType,
      discountAmount,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      valid: false,
      message: 'Failed to validate coupon',
      error: error.message,
    });
  }
});

export default router;
