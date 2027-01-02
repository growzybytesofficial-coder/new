import { lookupBusiness } from '../services/businessLookup.js';
import { listActivity, resendActivity, recordReceipt, msg91Webhook } from '../services/otpActivity.js';
import express from 'express';
import {
  registerUser,
  requestLoginOtp,
  verifyLoginOtp,
  verifyRegistrationOtp,
  adminLoginUser,
  verifyAdminLoginOtp,
  resendLoginOtp,
  refreshAccessToken,
  logoutUser,
  getMe,
  updateProfile,
  getUsers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  deleteCustomers,
  importCustomers,
} from '../controllers/authController.js';
import { protect, customerOnly } from '../middleware/authMiddleware.js';
import { requireAdminPermission, requireAnyAdminPermission } from '../middleware/adminMiddleware.js';
import {
  registerValidator,
  loginValidator,
  updateProfileValidator,
} from '../validators/authValidator.js';
import { adminAuthLimiter, gstLookupLimiter, authLimiter, loginOtpLimiter, verifyOtpLimiter, otpResendLimiter } from '../middleware/rateLimitMiddleware.js';

const router = express.Router();

// Public routes with rate limiting
router.post('/gst-details', gstLookupLimiter, async (req, res) => {
  const gstin = String(req.body?.gstin || '').trim().toUpperCase();
  if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(gstin)) {
    return res.status(400).json({ message: 'Enter a valid GSTIN.' });
  }
  try {
    const business = await lookupBusiness(gstin);
    return res.json({ business });
  } catch {
    return res.status(503).json({ message: 'GST lookup unavailable.' });
  }
});
router.post('/register', authLimiter, registerValidator, registerUser);
router.post('/request-login-otp', loginOtpLimiter, requestLoginOtp);
router.post('/login', loginOtpLimiter, (req, res, next) => {
  req.body = { identifier: req.body?.identifier || req.body?.email || req.body?.phone };
  return requestLoginOtp(req, res, next);
});
router.post('/verify-login-otp', verifyOtpLimiter, verifyLoginOtp);
router.post('/verify-registration-otp', verifyOtpLimiter, verifyRegistrationOtp);
router.post('/admin-login', adminAuthLimiter, loginValidator, adminLoginUser);
router.post('/verify-admin-login-otp', adminAuthLimiter, verifyAdminLoginOtp);
router.post('/resend-otp', otpResendLimiter, resendLoginOtp);
router.post('/refresh', refreshAccessToken);
router.post('/admin-refresh', refreshAccessToken);
router.post('/admin-logout', logoutUser);
router.post('/logout', logoutUser);

// Protected routes
router.get('/otp-activity', protect, requireAdminPermission('customers', 'view'), listActivity);
router.post('/otp-activity/:id/resend', protect, requireAdminPermission('customers', 'manage'), authLimiter, resendActivity);
router.post('/otp-receipts', recordReceipt);
router.post('/msg91-webhook', msg91Webhook());
router.get('/me', protect, customerOnly, getMe);
router.put('/profile', protect, customerOnly, updateProfileValidator, updateProfile);
router.get('/users', protect, requireAnyAdminPermission(['customers', 'cashbacks'], 'view'), getUsers);
router.post('/users/import', protect, requireAdminPermission('customers', 'manage'), importCustomers);
router.post('/users', protect, requireAdminPermission('customers', 'manage'), createCustomer);
router.delete('/users', protect, requireAdminPermission('customers', 'manage'), deleteCustomers);
router.put('/users/:id', protect, requireAdminPermission('customers', 'manage'), updateCustomer);
router.delete('/users/:id', protect, requireAdminPermission('customers', 'manage'), deleteCustomer);

export default router;
