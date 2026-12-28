import jwt from 'jsonwebtoken';
import asyncHandler from '../utils/asyncHandler.js';
import User from '../models/User.js';
import AdminUser from '../models/AdminUser.js';

export const protect = asyncHandler(async (req, res, next) => {
  let token;

  // Get token from Authorization header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token provided',
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET || 'fallback_access_secret_1234567890'
    );
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, token validation failed',
    });
  }

  const isAdminToken = decoded.tokenType === 'admin';
  const user = isAdminToken
    ? await AdminUser.findById(decoded.id)
    : await User.findById(decoded.id);

  if (!user || (!isAdminToken && Number(decoded.sessionVersion ?? 0) !== user.sessionVersion)) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, user not found',
    });
  }

  if (user.isBlocked) {
    return res.status(403).json({
      success: false,
      message: 'User account is blocked. Please contact support.',
    });
  }

  if (isAdminToken && user.status !== 'Active') {
    return res.status(403).json({ success: false, message: 'Staff account is suspended.' });
  }

  req.authType = isAdminToken ? 'admin' : 'customer';
  req.user = user;
  next();
});

export const customerOnly = (req, res, next) => {
  if (req.authType !== 'customer') {
    return res.status(401).json({ success: false, message: 'Please sign in with your customer account.' });
  }
  next();
};
