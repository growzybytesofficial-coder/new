import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { getPool, query } from '../config/db.js';

const userFields = [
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
  'resetPasswordToken',
  'resetPasswordExpire',
  'createdAt',
  'updatedAt',
];

const parseAddresses = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const toBoolean = (value) => value === true || value === 1 || value === '1';

class UserRecord {
  constructor(row, includePassword = false) {
    this._id = row.id;
    Object.defineProperty(this, 'sessionVersion', { value: Number(row.sessionVersion || 0) });
    Object.defineProperty(this, 'id', { get: () => this._id });
    for (const field of userFields) {
      this[field] = field === 'addresses' ? parseAddresses(row[field]) : row[field];
    }
    this.isBlocked = toBoolean(this.isBlocked);
    this.forcePasswordChange = toBoolean(this.forcePasswordChange);
    if (includePassword) this.password = row.password;
    Object.defineProperty(this, '_originalPassword', {
      value: this.password,
      writable: true,
    });
  }

  toObject() {
    return Object.fromEntries(
      Object.entries(this).filter(([key]) => (
        key !== '_originalPassword' &&
        key !== 'password' &&
        key !== 'resetPasswordToken' &&
        key !== 'resetPasswordExpire'
      ))
    );
  }

  async matchPassword(enteredPassword) {
    if (!this.password) return false;
    return bcrypt.compare(enteredPassword, this.password);
  }

  async save() {
    const passwordChanged = this.password !== this._originalPassword;
    if (passwordChanged) {
      this.password = await bcrypt.hash(this.password, await bcrypt.genSalt(10));
      this._originalPassword = this.password;
    }
    this.email = String(this.email).trim().toLowerCase();
    this.updatedAt = new Date();

    const values = [
      this.name,
      this.email,
      this.phone || null,
      this.role || 'customer',
      this.companyName || '',
      this.panNumber || '',
      this.gstin || '',
      this.dateOfBirth || null,
      this.referralCode || '',
      this.status || 'Active',
      Number(this.cashbackBalance) || 0,
      Number(this.usedCashback) || 0,
      Number(this.orderCount) || 0,
      Number(this.totalSpent) || 0,
      Number(this.referralCount) || 0,
      this.lastActive || null,
      this.isBlocked ? 1 : 0,
      this.forcePasswordChange ? 1 : 0,
      JSON.stringify(this.addresses || []),
      this.resetPasswordToken || null,
      this.resetPasswordExpire || null,
      this._id,
    ];
    const passwordUpdate = passwordChanged ? ', password = ?' : '';
    if (passwordChanged) values.splice(values.length - 1, 0, this.password);

    await query(
      `UPDATE users SET
        name = ?, email = ?, phone = ?, role = ?, companyName = ?, panNumber = ?, gstin = ?, dateOfBirth = ?, referralCode = ?,
        status = ?, cashbackBalance = ?, usedCashback = ?, orderCount = ?, totalSpent = ?,
        referralCount = ?, lastActive = ?, isBlocked = ?, forcePasswordChange = ?,
        addresses = ?, resetPasswordToken = ?, resetPasswordExpire = ?${passwordUpdate}
       WHERE id = ?`,
      values
    );
    return this;
  }
}

const toRecord = (row, includePassword = false) => (
  row ? new UserRecord(row, includePassword) : null
);

export const findById = async (id, { includePassword = false } = {}) => {
  const [rows] = await query('SELECT * FROM users WHERE id = ? LIMIT 1', [String(id)]);
  return toRecord(rows[0], includePassword);
};

export const findByEmail = async (email, { includePassword = false } = {}) => {
  const [rows] = await query(
    'SELECT * FROM users WHERE email = ? LIMIT 1',
    [String(email).trim().toLowerCase()]
  );
  return toRecord(rows[0], includePassword);
};

export const findByResetToken = async (token) => {
  const [rows] = await query(
    'SELECT * FROM users WHERE resetPasswordToken = ? AND resetPasswordExpire > CURRENT_TIMESTAMP LIMIT 1',
    [token]
  );
  return toRecord(rows[0]);
};

export const findAll = async () => {
  // Use the same email association as /orders/my-orders. Billing follows
  // the dashboard's delivered invoice total, including wallet payments.
  const [rows] = await query(`
    SELECT u.*, totals.ordersPlaced, totals.deliveredBilling
    FROM users u
    LEFT JOIN (
      SELECT LOWER(TRIM(customerEmail)) AS accountEmail, COUNT(*) AS ordersPlaced,
        SUM(CASE WHEN LOWER(TRIM(status)) = 'delivered' THEN totalAmount ELSE 0 END) AS deliveredBilling
      FROM orders GROUP BY LOWER(TRIM(customerEmail))
    ) totals ON totals.accountEmail = LOWER(TRIM(u.email))
    ORDER BY u.createdAt DESC, u.id DESC
  `);
  return rows.map(row => ({
    ...toRecord(row).toObject(),
    orderCount: Number(row.ordersPlaced ?? 0),
    totalSpent: Number(row.deliveredBilling ?? 0),
  }));
};

export const create = async (data) => {
  const password = data.passwordIsHashed
    ? data.password
    : await bcrypt.hash(data.password, await bcrypt.genSalt(10));
  const id = data._id || data.id || randomBytes(12).toString('hex');
  const status = data.status || 'Active';
  const isBlocked = data.isBlocked === undefined
    ? ['suspended', 'blocked', 'pendingapproval', 'pending approval', 'inactive', 'disabled']
      .includes(String(status).toLowerCase())
    : Boolean(data.isBlocked);
  await query(
    `INSERT INTO users
      (id, name, email, password, phone, role, companyName, panNumber, gstin, dateOfBirth, referralCode, status,
       cashbackBalance, usedCashback, orderCount, totalSpent, referralCount, lastActive,
       isBlocked, forcePasswordChange, addresses)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)` ,
    [
      id,
      String(data.name).trim(),
      String(data.email).trim().toLowerCase(),
      password,
      data.phone || null,
      data.role || 'customer',
      data.companyName || '',
      data.panNumber || '',
      data.gstin || '',
      data.dateOfBirth || null,
      data.referralCode || '',
      status,
      Number(data.cashbackBalance) || 0,
      Number(data.usedCashback) || 0,
      Number(data.orderCount) || 0,
      Number(data.totalSpent) || 0,
      Number(data.referralCount) || 0,
      data.lastActive || new Date(),
      isBlocked ? 1 : 0,
      data.forcePasswordChange ? 1 : 0,
      JSON.stringify(data.addresses || []),
    ]
  );
  return findById(id);
};

export const updateById = async (id, fields) => {
  const user = await findById(id);
  if (!user) return null;
  for (const [field, value] of Object.entries(fields)) {
    if (field !== 'password' && field !== 'resetPasswordToken' && field !== 'resetPasswordExpire') {
      user[field] = value;
    }
  }
  await user.save();
  return findById(id);
};

export const deleteMany = async (ids) => {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      `DELETE FROM users WHERE id IN (${ids.map(() => '?').join(', ')})`,
      ids.map(String)
    );
    await connection.commit();
    return result.affectedRows;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export default { findById, findByEmail, findByResetToken, findAll, create, updateById, deleteMany };
