import express from 'express';
import { protect, customerOnly } from '../middleware/authMiddleware.js';
import { requireAdminPermission } from '../middleware/adminMiddleware.js';
import Wallet from '../models/Wallet.js';

const router = express.Router();

router.get('/', protect, customerOnly, async (req, res) => {
  try {
    const wallet = await Wallet.creditEligibleDeliveredOrders(req.user.id, req.user.email);
    if (!wallet) {
      return res.status(404).json({ success: false, message: 'Customer wallet not found.' });
    }
    const cashbackPerDeliveredOrder = await Wallet.getCashbackPerDeliveredOrder();
    return res.status(200).json({
      success: true,
      wallet: { ...wallet, cashbackPerDeliveredOrder },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load your wallet.',
      error: error.message,
    });
  }
});

router.get('/admin/transactions', protect, requireAdminPermission('cashbacks', 'view'), async (req, res) => {
  try {
    const transactions = await Wallet.getRecentWalletTransactions(req.query.limit);
    return res.status(200).json({ success: true, transactions });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load wallet transactions.',
      error: error.message,
    });
  }
});

router.post('/admin/customers/:id/adjust', protect, requireAdminPermission('cashbacks', 'manage'), async (req, res) => {
  let { amount, note, expectedBalance, newBalance } = req.body || {};
  if (expectedBalance !== undefined || newBalance !== undefined) {
    const valid = value => Number.isFinite(value) && value >= 0 && value < 1e10 && Number(value.toFixed(2)) === value;
    if (!valid(expectedBalance) || !valid(newBalance) || newBalance === expectedBalance) {
      return res.status(400).json({ success: false, message: 'Enter a different non-negative balance with up to two decimal places.' });
    }
    amount = (Math.round(newBalance * 100) - Math.round(expectedBalance * 100)) / 100;
    note = 'Cashback correction: INR ' + expectedBalance.toFixed(2) + ' to INR ' + newBalance.toFixed(2);
  }
  if (!Number.isFinite(Number(amount)) || Number(amount) === 0 ||
    (note !== undefined && (typeof note !== 'string' || note.length > 255))) {
    return res.status(400).json({
      success: false,
      message: 'Provide a non-zero adjustment amount and an optional note up to 255 characters.',
    });
  }

  try {
    const adjustment = await Wallet.adjustWalletBalance(req.params.id, Number(amount), note, expectedBalance);
    return res.status(200).json({
      success: true,
      message: 'Wallet balance updated successfully.',
      user: adjustment.user,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to adjust wallet balance.',
    });
  }
});

export default router;
