import { checkCoupon } from '../../../shared/orderPolicy.mjs';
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
    const result = checkCoupon(coupon, purchaseAmount);
    if (!result.valid) return res.json({ success: true, valid: false, ...result });
    const { discountType, discountAmount, minPurchase, maxUsage, usageCount } = result;
    return res.json({
      success: true, valid: true, discountType, discountAmount,
      coupon: { code, discountType, discountAmount, minPurchase, maxUsage, usageCount, status: coupon.status },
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
