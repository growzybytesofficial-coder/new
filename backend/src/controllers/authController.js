import crypto from 'crypto';
import User from '../models/User.js';
import AdminUser from '../models/AdminUser.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  generateAccessToken,
  generateAdminAccessToken,
  sendTokenResponse,
  sendAdminTokenResponse,
} from '../utils/generateToken.js';
import { sendEmail } from '../services/emailService.js';
import jwt from 'jsonwebtoken';
import {
  beginOtpChallenge,
  resendOtpChallenge,
  verifyOtpChallenge,
  normalizeOtpPhone,
  isOtpEnabledForPurpose,
} from '../services/msg91OtpService.js';
import bcrypt from 'bcryptjs';

const isEmailSystemEnabled = () => process.env.EMAIL_ENABLED === 'true';
const otpDisabledResponse = (res) => res.status(410).json({ success: false, message: 'OTP verification is currently disabled.' });

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    phone,
    companyName,
    panNumber,
    gstin,
    dateOfBirth,
    referralCode,
    address,
    city,
    state,
    area,
    pincode,
    role,
  } = req.body;

  // Check if email already exists
  const emailExists = await User.findByEmail(email);
  if (emailExists) {
    return res.status(400).json({
      success: false,
      message: 'User already exists with this email address',
    });
  }

  // Determine starting status. If they are wholesaling, they start as PendingApproval
  const startingStatus = (role === 'wholesaler') ? 'PendingApproval' : 'Active';

  const passwordHash = await bcrypt.hash(password, await bcrypt.genSalt(10));
  const payload = { name, email, password: passwordHash, passwordIsHashed: true, phone, companyName, panNumber, gstin, dateOfBirth, referralCode, address, city, state, area, pincode, role, startingStatus };
  if (!isOtpEnabledForPurpose('register')) {
    const user = await User.create({
      name, email, password: passwordHash, passwordIsHashed: true, phone,
      role: role || 'customer', companyName: companyName || '', panNumber: panNumber || '',
      gstin: gstin || '', dateOfBirth: dateOfBirth || null, referralCode: referralCode || '',
      addresses: [{ street: address, phone, city, state, area, zipCode: pincode, isDefault: true }],
      status: startingStatus,
    });
    if (!user) return res.status(400).json({ success: false, message: 'Invalid user data provided.' });
    return sendTokenResponse(user, 201, res);
  }
  const challenge = await beginOtpChallenge({ phone, email, purpose: 'register', payload });
  res.status(200).json({ success: true, otpRequired: true, ...challenge, message: 'Verification code sent to your mobile number and email address.' });
});

export const verifyLoginOtp = asyncHandler(async (req, res) => {
  if (!isOtpEnabledForPurpose('login')) return otpDisabledResponse(res);
  const { challengeId, otp } = req.body;
  const challenge = await verifyOtpChallenge(challengeId, otp, 'login');
  if (!challenge) return res.status(400).json({ success: false, message: 'OTP is invalid, expired, or the request has expired.' });
  const user = await User.findById(challenge.payload.userId);
  if (!user || user.isBlocked) return res.status(401).json({ success: false, message: 'Account could not be authenticated.' });
  sendTokenResponse(user, 200, res);
});

export const adminLoginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await AdminUser.findByEmail(email, { includePassword: true });
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ success: false, message: 'Invalid administrative credentials.' });
  }
  if (!['admin', 'manager', 'staff'].includes(String(user.role || '').toLowerCase())) {
    return res.status(403).json({ success: false, message: 'This account does not have admin panel access.' });
  }
  if (user.isBlocked || user.status !== 'Active') {
    return res.status(403).json({ success: false, message: 'This staff account is suspended.' });
  }
  if (!isOtpEnabledForPurpose('admin-login')) return sendAdminTokenResponse(user, 200, res);
  if (!user.phone) {
    return res.status(400).json({ success: false, message: 'No mobile number is saved on this staff profile. Ask an administrator to add one.' });
  }
  let challenge;
  try {
    challenge = await beginOtpChallenge({
      phone: user.phone,
      email: user.email,
      purpose: 'admin-login',
      payload: { userId: user.id || user._id },
    });
  } catch (error) {
    if (error.message.includes('not configured')) {
      return res.status(503).json({ success: false, message: 'Admin OTP is not configured on the server.' });
    }
    throw error;
  }
  res.status(200).json({ success: true, otpRequired: true, ...challenge, message: 'Verification code sent to the mobile number and email saved on this staff profile.' });
});

export const verifyAdminLoginOtp = asyncHandler(async (req, res) => {
  if (!isOtpEnabledForPurpose('admin-login')) return otpDisabledResponse(res);
  const { challengeId, otp } = req.body;
  const challenge = await verifyOtpChallenge(challengeId, otp, 'admin-login');
  if (!challenge) return res.status(400).json({ success: false, message: 'OTP is invalid, expired, or the request has expired.' });
  const user = await AdminUser.findById(challenge.payload.userId);
  let phoneMatchesChallenge = false;
  try { phoneMatchesChallenge = normalizeOtpPhone(user?.phone) === challenge.mobile; } catch { /* Missing/invalid staff phone */ }
  if (!user || !['admin', 'manager', 'staff'].includes(String(user.role || '').toLowerCase()) || user.isBlocked || user.status !== 'Active' || !phoneMatchesChallenge) {
    return res.status(403).json({ success: false, message: 'This staff account is no longer active.' });
  }
  sendAdminTokenResponse(user, 200, res);
});

export const resendLoginOtp = asyncHandler(async (req, res) => {
  if (!isOtpEnabledForPurpose(purpose)) return otpDisabledResponse(res);
  const { challengeId, purpose } = req.body || {};
  if (!['admin-login', 'login', 'register'].includes(String(purpose || ''))) {
    return res.status(400).json({ success: false, message: 'Invalid OTP request.' });
  }
  const result = await resendOtpChallenge(challengeId, purpose);
  return res.status(200).json({ success: true, message: result.message });
});

export const verifyRegistrationOtp = asyncHandler(async (req, res) => {
  if (!isOtpEnabledForPurpose('register')) return otpDisabledResponse(res);
  const { challengeId, otp } = req.body;
  const challenge = await verifyOtpChallenge(challengeId, otp, 'register');
  if (!challenge) return res.status(400).json({ success: false, message: 'OTP is invalid, expired, or the request has expired.' });
  const data = challenge.payload;
  if (normalizeOtpPhone(data.phone) !== challenge.mobile) {
    return res.status(400).json({ success: false, message: 'Mobile number verification did not match.' });
  }
  if (await User.findByEmail(data.email)) {
    return res.status(400).json({ success: false, message: 'User already exists with this email address.' });
  }
  const user = await User.create({
    name: data.name, email: data.email, password: data.password, passwordIsHashed: true, phone: data.phone,
    role: data.role || 'customer', companyName: data.companyName || '', panNumber: data.panNumber || '',
    gstin: data.gstin || '', dateOfBirth: data.dateOfBirth || null, referralCode: data.referralCode || '',
    addresses: [{ street: data.address, phone: data.phone, city: data.city, state: data.state, area: data.area, zipCode: data.pincode, isDefault: true }],
    status: data.startingStatus,
  });
  if (!user) return res.status(400).json({ success: false, message: 'Invalid user data provided.' });
  sendTokenResponse(user, 201, res);
});

// @desc    Login user & get tokens
// @route   POST /api/auth/login
// @access  Public
export const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user by email (include password field)
  const user = await User.findByEmail(email, { includePassword: true });

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password',
    });
  }

  // Match password
  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password',
    });
  }

  if (user.isBlocked) {
    return res.status(403).json({
      success: false,
      message: 'This account has been blocked. Please contact support.',
    });
  }

  if (!isOtpEnabledForPurpose('login')) return sendTokenResponse(user, 200, res);

  let challenge;
  try {
    challenge = await beginOtpChallenge({ phone: user.phone, email: user.email, purpose: 'login', payload: { userId: user.id || user._id } });
  } catch (error) {
    if (error.message.includes('valid mobile number')) {
      return res.status(400).json({ success: false, message: 'A valid mobile number is required for OTP login.' });
    }
    throw error;
  }
  res.status(200).json({ success: true, otpRequired: true, ...challenge, message: 'Verification code sent to your registered mobile number and email address.' });
});

// @desc    Refresh Access Token
// @route   POST /api/auth/refresh
// @access  Public
export const refreshAccessToken = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    res.status(401);
    throw new Error('No refresh token provided');
  }

  let decoded;
  try {
    decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET || 'fallback_refresh_secret_1234567890'
    );
  } catch (error) {
    res.status(401);
    throw new Error('Refresh token is invalid or expired');
  }

  const isAdminToken = decoded.tokenType === 'admin';
  const user = isAdminToken
    ? await AdminUser.findById(decoded.id)
    : await User.findById(decoded.id);
  if (!user) {
    res.status(401);
    throw new Error('User associated with token not found');
  }

  if (user.isBlocked || (isAdminToken && (
    user.status !== 'Active' ||
    !['admin', 'manager', 'staff'].includes(String(user.role || '').toLowerCase())
  ))) {
    res.status(403);
    throw new Error('Account is inactive and cannot refresh session');
  }

  const accessToken = isAdminToken
    ? generateAdminAccessToken(user.id)
    : generateAccessToken(user._id);

  res.status(200).json({
    success: true,
    accessToken,
  });
});

// @desc    Logout user & clear cookie
// @route   POST /api/auth/logout
// @access  Public
export const logoutUser = asyncHandler(async (req, res) => {
  res.cookie('refreshToken', 'none', {
    httpOnly: true,
    expires: new Date(Date.now() + 10 * 1000), // expire in 10s
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

// @desc    Get current logged in user details
// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  res.status(200).json({
    success: true,
    user,
  });
});

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id, { includePassword: true });

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Update plain fields
  user.name = req.body.name || user.name;
  user.phone = req.body.phone || user.phone;
  if (req.body.addresses !== undefined) {
    if (!Array.isArray(req.body.addresses)) {
      res.status(400);
      throw new Error('Addresses must be an array');
    }
    const existingAddresses = user.addresses || [];
    const addedAddresses = req.body.addresses.filter((address) => (
      !existingAddresses.some((existing) => JSON.stringify(existing) === JSON.stringify(address))
    ));
    for (const address of addedAddresses) {
      const phoneDigits = String(address?.phone || '').replace(/\D/g, '');
      if (!String(address?.street || '').trim() ||
        !String(address?.city || '').trim() ||
        !String(address?.state || '').trim() ||
        !/^\d{6}$/.test(String(address?.zipCode || '').trim()) ||
        phoneDigits.length < 10 || phoneDigits.length > 15) {
        res.status(400);
        throw new Error('New addresses require a street address, city, state, valid 6-digit pincode, and valid mobile number');
      }
    }
    user.addresses = req.body.addresses;
  }

  // Handle password update if specified
  if (req.body.newPassword) {
    if (!req.body.currentPassword) {
      res.status(400);
      throw new Error('Current password is required to set a new password');
    }

    const isMatch = await user.matchPassword(req.body.currentPassword);
    if (!isMatch) {
      res.status(400);
      throw new Error('Incorrect current password');
    }

    user.password = req.body.newPassword;
    user.forcePasswordChange = false; // Reset force flag if they changed it
  }

  const updatedUser = await user.save();

  // Return user details (omit password)
  const userObj = updatedUser.toObject();
  delete userObj.password;

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    user: userObj,
  });
});

// @desc    Forgot Password - Request reset link
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = asyncHandler(async (req, res) => {
  if (!isEmailSystemEnabled()) {
    return res.status(410).json({
      success: false,
      message: 'Email password reset is currently disabled.',
    });
  }
  const { email } = req.body;
  const user = await User.findByEmail(email);

  if (!user) {
    // Return success to avoid user enumeration attacks, but still log
    console.log(`Password reset requested for non-existent email: ${email}`);
    return res.status(200).json({
      success: true,
      message: 'If that email exists in our records, a reset link has been sent.',
    });
  }

  // Generate Reset Token
  const resetToken = crypto.randomBytes(20).toString('hex');

  // Hash token and set database values with 30m expiration
  user.resetPasswordToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
  user.resetPasswordExpire = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

  await user.save();

  // Create reset url
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:3003';
  const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

  const message = `
    You are receiving this email because you (or someone else) have requested the reset of a password.
    Please make a POST request to: \n\n ${resetUrl} \n\n
    This link will expire in 30 minutes. If you did not request this, please ignore this email.
  `;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; rounded-lg">
      <h2 style="color: #c8102e; text-align: center;">IT SAATHI</h2>
      <p>Hello ${user.name},</p>
      <p>You requested a password reset for your account. Please click the button below to set a new password:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${resetUrl}" style="background-color: #c8102e; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Reset Password</a>
      </div>
      <p style="color: #64748b; font-size: 14px;">This link will expire in 30 minutes. If you did not request this, please ignore this email.</p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;">
      <p style="color: #64748b; font-size: 12px; text-align: center;">IT SAATHI © 2026. All rights reserved.</p>
    </div>
  `;

  const emailResult = await sendEmail({
    to: user.email,
    subject: 'IT SAATHI - Password Reset Request',
    text: message,
    html,
  });

  if (emailResult.error) {
    user.resetPasswordToken = null;
    user.resetPasswordExpire = null;
    await user.save();

    res.status(500);
    throw new Error('Email could not be sent. Please try again later.');
  }

  res.status(200).json({
    success: true,
    message: 'Reset link sent successfully to email.',
  });
});

// @desc    Reset Password
// @route   POST /api/auth/reset-password/:token
// @access  Public
export const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  // Hash received token to compare with database
  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  const user = await User.findByResetToken(hashedToken);

  if (!user) {
    res.status(400);
    throw new Error('Invalid or expired password reset token');
  }

  // Set new password
  user.password = password;
  user.resetPasswordToken = null;
  user.resetPasswordExpire = null;
  user.forcePasswordChange = false; // Reset force flag if any

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password reset successful. You can now log in.',
  });
});

// @desc    Get all users (Admin only)
// @route   GET /api/auth/users
// @access  Private/Admin
export const getUsers = asyncHandler(async (req, res) => {
  const users = await User.findAll();

  res.status(200).json({
    success: true,
    users,
  });
});

const customerFields = [
  'name',
  'email',
  'phone',
  'role',
  'companyName',
  'panNumber',
  'gstin',
  'dateOfBirth',
  'referralCode',
  'status',
  'cashbackBalance',
  'usedCashback',
  'orderCount',
  'totalSpent',
  'referralCount',
  'lastActive',
  'isBlocked',
  'forcePasswordChange',
  'addresses',
];
const blockedStatuses = new Set(['suspended', 'blocked', 'pendingapproval', 'pending approval', 'inactive', 'disabled']);
const normalizeImportedCustomerRole = (value) => {
  const role = String(value || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (['customer', 'retailer', 'wholesaler', 'manager', 'admin'].includes(role)) return role;
  if (['b2b', 'wholesale', 'dealer', 'distributor', 'reseller'].includes(role)) return 'wholesaler';
  // Generic legacy labels do not grant elevated B2B or admin access.
  return 'customer';
};

const validateCustomer = (body, { creating = false, importing = false } = {}) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Customer data must be an object';
  }
  if (creating && !String(body.name || '').trim()) return 'Customer name is required';
  if (creating && !String(body.email || '').trim()) return 'Customer email is required';
  if (body.name !== undefined && !String(body.name).trim()) return 'Customer name cannot be empty';
  if (body.name !== undefined && String(body.name).length > 255) return 'Customer name cannot exceed 255 characters';
  if (body.email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(body.email).trim())) {
    return 'A valid customer email is required';
  }
  if (body.email !== undefined && String(body.email).trim().length > 254) return 'Customer email cannot exceed 254 characters';
  for (const [field, maxLength] of Object.entries({
    phone: 64,
    companyName: 255,
    panNumber: 10,
    gstin: 32,
    referralCode: 64,
  })) {
    if (body[field] !== undefined && body[field] !== null &&
      (typeof body[field] !== 'string' || body[field].length > maxLength)) {
      return `${field} must be a string of at most ${maxLength} characters`;
    }
  }
  if (!importing && body.role !== undefined && !['customer', 'retailer', 'wholesaler', 'manager', 'admin'].includes(String(body.role))) {
    return 'Role must be customer, retailer, wholesaler, manager, or admin';
  }
  if (body.status !== undefined && (!String(body.status).trim() || String(body.status).length > 32)) {
    return 'Status must contain 1 to 32 characters';
  }
  if (body.dateOfBirth !== undefined && body.dateOfBirth !== null && body.dateOfBirth !== '') {
    const value = String(body.dateOfBirth).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`)) || value > new Date().toISOString().slice(0, 10)) {
      return 'dateOfBirth must be a valid date that is not in the future';
    }
  }
  for (const field of ['cashbackBalance', 'usedCashback', 'totalSpent', 'orderCount', 'referralCount']) {
    if (body[field] === undefined) continue;
    const number = Number(body[field]);
    if (!Number.isFinite(number) || number < 0 ||
      (['orderCount', 'referralCount'].includes(field) && !Number.isInteger(number))) {
      return `${field} must be a non-negative ${['orderCount', 'referralCount'].includes(field) ? 'integer' : 'number'}`;
    }
  }
  for (const field of ['isBlocked', 'forcePasswordChange']) {
    if (body[field] !== undefined && typeof body[field] !== 'boolean') {
      return `${field} must be a boolean`;
    }
  }
  if (body.lastActive !== undefined && body.lastActive !== null && Number.isNaN(new Date(body.lastActive).getTime())) {
    return 'lastActive must be a valid date or null';
  }
  if (body.addresses !== undefined && !Array.isArray(body.addresses)) {
    return 'addresses must be an array';
  }
  if (!importing && Array.isArray(body.addresses)) {
    for (const address of body.addresses) {
      const phoneDigits = String(address?.phone || '').replace(/\D/g, '');
      if (!String(address?.street || '').trim() ||
        !String(address?.city || '').trim() ||
        !String(address?.state || '').trim() ||
        !/^\d{6}$/.test(String(address?.zipCode || '').trim()) ||
        phoneDigits.length < 10 || phoneDigits.length > 15) {
        return 'Each delivery address requires a street address, city, state, valid 6-digit pincode, and valid mobile number';
      }
    }
  }
  return null;
};

const customerFieldsFrom = (body, { importing = false } = {}) => {
  const fields = {};
  for (const field of customerFields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) fields[field] = body[field];
  }
  if (importing && fields.role !== undefined) fields.role = normalizeImportedCustomerRole(fields.role);
  if (fields.email !== undefined) fields.email = String(fields.email).trim().toLowerCase();
  if (fields.name !== undefined) fields.name = String(fields.name).trim();
  if (fields.status !== undefined) {
    const status = String(fields.status).trim().toLowerCase();
    if (blockedStatuses.has(status)) fields.isBlocked = true;
    else if (['active', 'approved', 'enabled'].includes(status)) fields.isBlocked = false;
  }
  if (importing) delete fields.password;
  return fields;
};

const respondDatabaseConflict = (res, error) => {
  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ success: false, message: 'A customer with this email already exists' });
  }
  return res.status(500).json({ success: false, message: 'Failed to save customer', error: error.message });
};

export const createCustomer = asyncHandler(async (req, res) => {
  const validationError = validateCustomer(req.body, { creating: true });
  if (validationError) return res.status(400).json({ success: false, message: validationError });

  const fields = customerFieldsFrom(req.body);
  const suppliedPassword = typeof req.body.password === 'string' ? req.body.password : '';
  const passwordLooksHashed = /^\$2[aby]\$/.test(suppliedPassword);
  if (suppliedPassword && !passwordLooksHashed && (suppliedPassword.length < 8 || suppliedPassword.length > 72)) {
    return res.status(400).json({ success: false, message: 'Password must be between 8 and 72 characters' });
  }
  const password = suppliedPassword && !passwordLooksHashed
    ? suppliedPassword
    : crypto.randomBytes(32).toString('hex');
  if (!suppliedPassword || passwordLooksHashed) fields.forcePasswordChange = true;

  try {
    const user = await User.create({ ...fields, password });
    return res.status(201).json({ success: true, user });
  } catch (error) {
    return respondDatabaseConflict(res, error);
  }
});

export const updateCustomer = asyncHandler(async (req, res) => {
  if (String(req.user.role || '').toLowerCase() !== 'admin' && req.body?.role === 'admin') {
    return res.status(403).json({ success: false, message: 'Only an administrator can assign the admin customer role.' });
  }
  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'cashbackBalance')) {
    return res.status(400).json({
      success: false,
      message: 'Use the wallet adjustment endpoint to change a customer balance.',
    });
  }
  const validationError = validateCustomer(req.body);
  if (validationError) return res.status(400).json({ success: false, message: validationError });
  const fields = customerFieldsFrom(req.body);
  if (!Object.keys(fields).length) {
    return res.status(400).json({ success: false, message: 'At least one supported customer field is required' });
  }
  try {
    const user = await User.updateById(req.params.id, fields);
    if (!user) return res.status(404).json({ success: false, message: 'Customer not found' });
    if (isConfiguredAdmin(user) && (
      user.role !== 'admin' || user.isBlocked || user.status !== 'Active'
    )) {
      user.role = 'admin';
      user.isBlocked = false;
      user.status = 'Active';
      await user.save();
    }
    return res.status(200).json({ success: true, user });
  } catch (error) {
    return respondDatabaseConflict(res, error);
  }
});

export const deleteCustomer = asyncHandler(async (req, res) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own admin account' });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Customer not found' });
    await User.deleteMany([String(req.params.id)]);
    return res.status(200).json({ success: true, user });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete customer', error: error.message });
  }
});

export const deleteCustomers = asyncHandler(async (req, res) => {
  const { ids } = req.body || {};
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500 ||
    ids.some((id) => typeof id !== 'string' || !id.trim() || id.length > 64)) {
    return res.status(400).json({
      success: false,
      message: 'ids must be a non-empty array of at most 500 valid customer IDs',
    });
  }
  const normalizedIds = [...new Set(ids.map((id) => id.trim()))];
  if (normalizedIds.includes(String(req.user._id))) {
    return res.status(400).json({ success: false, message: 'You cannot delete your own admin account' });
  }
  try {
    const deletedCount = await User.deleteMany(normalizedIds);
    return res.status(200).json({ success: true, deletedCount, ids: normalizedIds });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete customers', error: error.message });
  }
});

export const importCustomers = asyncHandler(async (req, res) => {
  const input = req.body?.users;
  if (!Array.isArray(input) || input.length === 0 || input.length > 500) {
    return res.status(400).json({ success: false, message: 'users must be a non-empty array of at most 500 records' });
  }
  if (String(req.user.role || '').toLowerCase() !== 'admin' &&
    input.some((entry) => normalizeImportedCustomerRole(entry?.role) === 'admin')) {
    return res.status(403).json({ success: false, message: 'Only an administrator can import admin customer roles.' });
  }
  for (let index = 0; index < input.length; index += 1) {
    const validationError = validateCustomer(input[index], { creating: true, importing: true });
    if (validationError) {
      return res.status(400).json({ success: false, message: `users[${index}]: ${validationError}` });
    }
  }

  try {
    const users = [];
    for (const entry of input) {
      const fields = customerFieldsFrom(entry, { importing: true });
      const existing = await User.findByEmail(fields.email);
      if (existing) {
        if (isConfiguredAdmin(existing)) {
          fields.role = 'admin';
          fields.status = 'Active';
          fields.isBlocked = false;
        }
        users.push(await User.updateById(existing._id, fields));
      } else {
        fields.forcePasswordChange = true;
        users.push(await User.create({
          ...fields,
          password: crypto.randomBytes(32).toString('hex'),
        }));
      }
    }
    return res.status(200).json({ success: true, users });
  } catch (error) {
    return respondDatabaseConflict(res, error);
  }
});

