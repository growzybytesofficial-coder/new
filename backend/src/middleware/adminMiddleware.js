import asyncHandler from '../utils/asyncHandler.js';

export const adminOnly = asyncHandler(async (req, res, next) => {
  if (req.authType === 'admin' && req.user && String(req.user.role || '').toLowerCase() === 'admin') {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Not authorized as an admin',
    });
  }
});

export const adminOrManager = asyncHandler(async (req, res, next) => {
  if (req.authType === 'admin' && req.user && ['admin', 'manager', 'staff'].includes(String(req.user.role || '').toLowerCase())) {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Not authorized. Requires administrative privileges.',
    });
  }
});
