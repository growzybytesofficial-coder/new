import express from 'express';
import {
  registerUser,
  loginUser,
  verifyLoginOtp,
  verifyRegistrationOtp,
  adminLoginUser,
  verifyAdminLoginOtp,
  resendLoginOtp,
  refreshAccessToken,
  logoutUser,
  getMe,
  updateProfile,
  forgotPassword,
  resetPassword,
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
  forgotPasswordValidator,
  resetPasswordValidator,
  updateProfileValidator,
} from '../validators/authValidator.js';
import { authLimiter } from '../middleware/rateLimitMiddleware.js';

const router = express.Router();

// Public routes with rate limiting
router.post('/register', authLimiter, registerValidator, registerUser);
router.post('/login', authLimiter, loginValidator, loginUser);
router.post('/verify-login-otp', authLimiter, verifyLoginOtp);
router.post('/verify-registration-otp', authLimiter, verifyRegistrationOtp);
router.post('/admin-login', authLimiter, loginValidator, adminLoginUser);
router.post('/verify-admin-login-otp', authLimiter, verifyAdminLoginOtp);
router.post('/resend-otp', authLimiter, resendLoginOtp);
router.post('/refresh', refreshAccessToken);
router.post('/logout', logoutUser);
router.post('/forgot-password', authLimiter, forgotPasswordValidator, forgotPassword);
router.post('/reset-password/:token', authLimiter, resetPasswordValidator, resetPassword);

// Protected routes
router.get('/me', protect, customerOnly, getMe);
router.put('/profile', protect, customerOnly, updateProfileValidator, updateProfile);
router.get('/users', protect, requireAnyAdminPermission(['customers', 'cashbacks'], 'view'), getUsers);
router.post('/users/import', protect, requireAdminPermission('customers', 'manage'), importCustomers);
router.post('/users', protect, requireAdminPermission('customers', 'manage'), createCustomer);
router.delete('/users', protect, requireAdminPermission('customers', 'manage'), deleteCustomers);
router.put('/users/:id', protect, requireAdminPermission('customers', 'manage'), updateCustomer);
router.delete('/users/:id', protect, requireAdminPermission('customers', 'manage'), deleteCustomer);

export default router;
