import express from 'express';
import AdminUser from '../models/AdminUser.js';
import { protect } from '../middleware/authMiddleware.js';
import { adminOnly, requireAdminPermission } from '../middleware/adminMiddleware.js';
import { normalizeOtpPhone } from '../services/msg91OtpService.js';
import { ADMIN_PERMISSION_IDS, normalizeAdminPermissions } from '../utils/adminPermissions.js';

const router = express.Router();
const staffRoles = new Set(['staff', 'manager', 'sub-admin', 'admin']);
const toStaffDto = (user) => ({
  id: user._id || user.id,
  name: user.name,
  email: user.email,
  phone: user.phone || '',
  role: user.role,
  permissions: user.permissions ?? null,
  status: user.status || 'Active',
});

router.get('/', protect, requireAdminPermission('staff', 'view'), async (req, res) => {
  const staff = (await AdminUser.findAll()).map(toStaffDto);
  return res.status(200).json({ success: true, staff });
});

router.post('/', protect, adminOnly, async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const role = String(req.body.role || 'staff').trim().toLowerCase();
  const permissions = normalizeAdminPermissions(req.body.permissions);
  let phone;

  if (name.length < 2 || name.length > 100) {
    return res.status(400).json({ success: false, message: 'Name must be between 2 and 100 characters.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ success: false, message: 'Enter a valid login email address.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
  }
  try {
    phone = `+${normalizeOtpPhone(req.body.phone)}`;
  } catch {
    return res.status(400).json({ success: false, message: 'Enter a valid mobile number with country code.' });
  }
  if (!staffRoles.has(role)) {
    return res.status(400).json({ success: false, message: 'Choose a valid staff role.' });
  }
  if (role !== 'admin' && !permissions) {
    return res.status(400).json({ success: false, message: 'Choose valid staff module permissions.' });
  }
  if (role !== 'admin' && !ADMIN_PERMISSION_IDS.some((moduleId) => moduleId !== 'staff' && permissions[moduleId].view)) {
    return res.status(400).json({ success: false, message: 'Grant at least one module permission to the new account.' });
  }
  if (role !== 'admin' && permissions.staff.view) {
    return res.status(400).json({ success: false, message: 'Staff account administration is restricted to administrators.' });
  }
  if (await AdminUser.findByEmail(email)) {
    return res.status(409).json({ success: false, message: 'An account already exists with this email.' });
  }
  const normalizedPhone = normalizeOtpPhone(phone);
  const users = await AdminUser.findAll();
  if (users.some((user) => staffRoles.has(String(user.role || '').toLowerCase()) && (() => {
    try { return normalizeOtpPhone(user.phone) === normalizedPhone; } catch { return false; }
  })())) {
    return res.status(409).json({ success: false, message: 'This mobile number is already assigned to another staff profile.' });
  }

  const user = await AdminUser.create({
    name, email, password, phone, role,
    permissions: role === 'admin' ? null : permissions,
    status: 'Active',
    isBlocked: false,
  });
  return res.status(201).json({ success: true, staff: toStaffDto(user) });
});

router.patch('/:id/phone', protect, adminOnly, async (req, res) => {
  let phone;
  try {
    phone = `+${normalizeOtpPhone(req.body.phone)}`;
  } catch {
    return res.status(400).json({ success: false, message: 'Enter a valid mobile number with country code.' });
  }
  const existingUser = await AdminUser.findById(req.params.id);
  if (!existingUser || !staffRoles.has(String(existingUser.role || '').toLowerCase())) {
    return res.status(404).json({ success: false, message: 'Staff account not found.' });
  }
  const normalizedPhone = normalizeOtpPhone(phone);
  const users = await AdminUser.findAll();
  if (users.some((user) => staffRoles.has(String(user.role || '').toLowerCase()) && String(user.id) !== String(req.params.id) && (() => {
    try { return normalizeOtpPhone(user.phone) === normalizedPhone; } catch { return false; }
  })())) {
    return res.status(409).json({ success: false, message: 'This mobile number is already assigned to another staff profile.' });
  }
  const user = await AdminUser.updateById(req.params.id, { phone });
  return res.status(200).json({ success: true, staff: toStaffDto(user) });
});

router.patch('/:id/permissions', protect, adminOnly, async (req, res) => {
  const permissions = normalizeAdminPermissions(req.body?.permissions);
  if (!permissions) {
    return res.status(400).json({ success: false, message: 'Choose valid staff module permissions.' });
  }
  if (permissions.staff.view) {
    return res.status(400).json({ success: false, message: 'Staff account administration is restricted to administrators.' });
  }
  const existingUser = await AdminUser.findById(req.params.id);
  if (!existingUser || !staffRoles.has(String(existingUser.role || '').toLowerCase())) {
    return res.status(404).json({ success: false, message: 'Staff account not found.' });
  }
  if (String(existingUser.role).toLowerCase() === 'admin') {
    return res.status(400).json({ success: false, message: 'Administrator accounts always have full access.' });
  }
  const user = await AdminUser.updateById(req.params.id, { permissions });
  return res.status(200).json({ success: true, staff: toStaffDto(user) });
});

router.patch('/:id/status', protect, adminOnly, async (req, res) => {
  const status = String(req.body.status || '').trim();
  if (!['Active', 'Suspended'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status must be Active or Suspended.' });
  }
  if (String(req.params.id) === String(req.user.id)) {
    return res.status(400).json({ success: false, message: 'You cannot suspend your own admin account.' });
  }
  const existingUser = await AdminUser.findById(req.params.id);
  if (!existingUser || !staffRoles.has(String(existingUser.role || '').toLowerCase())) {
    return res.status(404).json({ success: false, message: 'Staff account not found.' });
  }
  const user = await AdminUser.updateById(req.params.id, {
    status,
    isBlocked: status !== 'Active',
  });
  if (!user) {
    return res.status(404).json({ success: false, message: 'Staff account not found.' });
  }
  return res.status(200).json({ success: true, staff: toStaffDto(user) });
});

router.delete('/:id', protect, adminOnly, async (req, res) => {
  if (String(req.params.id) === String(req.user.id)) {
    return res.status(400).json({ success: false, message: 'You cannot remove your own admin account.' });
  }
  const user = await AdminUser.findById(req.params.id);
  if (!user || !staffRoles.has(String(user.role || '').toLowerCase())) {
    return res.status(404).json({ success: false, message: 'Staff account not found.' });
  }
  if (user.role === 'admin') {
    return res.status(400).json({ success: false, message: 'Administrator accounts cannot be removed from this directory.' });
  }
  await AdminUser.deleteById(req.params.id);
  return res.status(200).json({ success: true, id: req.params.id });
});

export default router;
