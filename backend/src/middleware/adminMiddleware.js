import asyncHandler from '../utils/asyncHandler.js';
import { hasAdminPermission } from '../utils/adminPermissions.js';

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
  if (req.authType === 'admin' && req.user && ['admin', 'manager', 'sub-admin', 'staff'].includes(String(req.user.role || '').toLowerCase())) {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Not authorized. Requires administrative privileges.',
    });
  }
});

export const requireAdminPermission = (moduleId, level = 'view') => asyncHandler(async (req, res, next) => {
  if (req.authType !== 'admin' || !req.user) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized for this administrative module.',
    });
  }
  if (!['view', 'manage'].includes(level)) {
    return res.status(500).json({ success: false, message: 'Invalid administrative permission level.' });
  }
  if (!hasAdminPermission(req.user, moduleId, level)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. ${moduleId} ${level} permission is required.`,
      code: 'ADMIN_PERMISSION_REQUIRED',
      module: moduleId,
      permission: level,
    });
  }
  next();
});

export const requireAnyAdminPermission = (moduleIds, level = 'view') => asyncHandler(async (req, res, next) => {
  if (req.authType !== 'admin' || !req.user) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized for this administrative module.',
    });
  }
  if (!Array.isArray(moduleIds) || !moduleIds.length || !['view', 'manage'].includes(level)) {
    return res.status(500).json({ success: false, message: 'Invalid administrative permission requirement.' });
  }
  if (!moduleIds.some((moduleId) => hasAdminPermission(req.user, moduleId, level))) {
    return res.status(403).json({
      success: false,
      message: `Access denied. ${moduleIds.join(' or ')} ${level} permission is required.`,
      code: 'ADMIN_PERMISSION_REQUIRED',
      modules: moduleIds,
      permission: level,
    });
  }
  next();
});
