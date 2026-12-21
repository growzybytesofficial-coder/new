import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { query } from '../config/db.js';
import { normalizeAdminPermissions } from '../utils/adminPermissions.js';

const parsePermissions = (value) => {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  if (typeof value !== 'string') return null;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const toRecord = (row, includePassword = false) => {
  if (!row) return null;
  const record = {
    id: row.id,
    _id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    role: row.role,
    permissions: parsePermissions(row.permissions),
    status: row.status,
    isBlocked: Boolean(row.isBlocked),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
  if (includePassword) record.password = row.password;
  record.matchPassword = async (enteredPassword) => (
    Boolean(record.password) && bcrypt.compare(enteredPassword, record.password)
  );
  record.toObject = () => ({
    id: record.id,
    _id: record._id,
    name: record.name,
    email: record.email,
    phone: record.phone,
    role: record.role,
    permissions: record.permissions,
    status: record.status,
    isBlocked: record.isBlocked,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  });
  return record;
};

const AdminUser = {
  async findById(id, { includePassword = false } = {}) {
    const [rows] = await query('SELECT * FROM admin_users WHERE id = ? LIMIT 1', [String(id)]);
    return toRecord(rows[0], includePassword);
  },

  async findByEmail(email, { includePassword = false } = {}) {
    const [rows] = await query('SELECT * FROM admin_users WHERE email = ? LIMIT 1', [String(email).trim().toLowerCase()]);
    return toRecord(rows[0], includePassword);
  },

  async findAll() {
    const [rows] = await query('SELECT * FROM admin_users ORDER BY createdAt DESC');
    return rows.map((row) => toRecord(row).toObject());
  },

  async create(data) {
    const password = await bcrypt.hash(data.password, await bcrypt.genSalt(10));
    const id = data.id || randomBytes(12).toString('hex');
    await query(
      `INSERT INTO admin_users (id, name, email, password, phone, role, permissions, status, isBlocked)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, String(data.name).trim(), String(data.email).trim().toLowerCase(), password,
        data.phone || null, data.role || 'staff',
        data.permissions == null ? null : JSON.stringify(normalizeAdminPermissions(data.permissions)),
        data.status || 'Active', data.isBlocked ? 1 : 0]
    );
    return this.findById(id);
  },

  async updateById(id, fields) {
    const allowed = ['name', 'email', 'phone', 'role', 'status', 'isBlocked', 'permissions'];
    const entries = Object.entries(fields).filter(([key]) => allowed.includes(key));
    if (!entries.length) return this.findById(id);
    const assignments = entries.map(([key]) => `\`${key}\` = ?`).join(', ');
    const values = entries.map(([key, value]) => {
      if (key === 'isBlocked') return value ? 1 : 0;
      if (key === 'permissions') return JSON.stringify(normalizeAdminPermissions(value));
      return value;
    });
    await query(`UPDATE admin_users SET ${assignments}, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`, [...values, String(id)]);
    return this.findById(id);
  },

  async deleteById(id) {
    const [result] = await query('DELETE FROM admin_users WHERE id = ?', [String(id)]);
    return result.affectedRows > 0;
  },
};

export default AdminUser;
