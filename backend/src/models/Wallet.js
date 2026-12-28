import { randomBytes } from 'crypto';
import { getPool, query } from '../config/db.js';

const mapTransaction = (row) => ({
  ...row,
  amount: Number(row.amount) || 0,
});

export const getCashbackPerDeliveredOrder = async () => {
  const [rows] = await query('SELECT state FROM admin_state WHERE id = 1 LIMIT 1');
  if (!rows.length) return 0;
  const state = typeof rows[0].state === 'string' ? JSON.parse(rows[0].state) : rows[0].state;
  const amount = Number(state?.storeSettings?.cashbackPerDeliveredOrder);
  return Number.isFinite(amount) && amount > 0 && amount <= 1000000 ? amount : 0;
};

export const getWalletSummary = async (userId) => {
  const [users] = await query(
    'SELECT cashbackBalance, usedCashback FROM users WHERE id = ? LIMIT 1',
    [String(userId)]
  );
  if (!users[0]) return null;

  const [totals] = await query(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'credit' THEN amount ELSE 0 END), 0) AS totalEarned,
       COALESCE(SUM(CASE WHEN type = 'debit' THEN amount ELSE 0 END), 0) AS totalDebited
     FROM wallet_transactions WHERE userId = ?`,
    [String(userId)]
  );
  const [transactions] = await query(
    `SELECT id, orderId, type, amount, description, createdAt
     FROM wallet_transactions WHERE userId = ?
     ORDER BY createdAt DESC LIMIT 100`,
    [String(userId)]
  );

  return {
    balance: Number(users[0].cashbackBalance) || 0,
    usedCashback: Number(users[0].usedCashback) || 0,
    totalEarned: Number(totals[0]?.totalEarned) || 0,
    totalDebited: Number(totals[0]?.totalDebited) || 0,
    transactions: transactions.map(mapTransaction),
  };
};

export const creditDeliveredOrder = async ({ orderId, customerEmail, amount }) => {
  const reward = Number(amount);
  if (!orderId || !customerEmail || !Number.isFinite(reward) || reward <= 0) return false;

  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [users] = await connection.execute(
      'SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1 FOR UPDATE',
      [String(customerEmail).trim().toLowerCase()]
    );
    if (!users[0]) {
      await connection.commit();
      return false;
    }

    const [result] = await connection.execute(
      `INSERT IGNORE INTO wallet_transactions
        (id, userId, orderId, type, amount, description)
       VALUES (?, ?, ?, 'credit', ?, ?)`,
      [
        randomBytes(12).toString('hex'),
        users[0].id,
        String(orderId),
        reward,
        `Cashback for delivered order ${orderId}`,
      ]
    );
    if (result.affectedRows) {
      await connection.execute(
        'UPDATE users SET cashbackBalance = cashbackBalance + ? WHERE id = ?',
        [reward, users[0].id]
      );
    }

    await connection.commit();
    return result.affectedRows > 0;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const creditEligibleDeliveredOrders = async (userId, email) => {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const [orders] = await query(
    `SELECT o.orderId, o.customerEmail, o.cashbackReward
     FROM orders o
     WHERE LOWER(o.customerEmail) = ? AND o.status = 'Delivered' AND o.cashbackReward > 0
       AND NOT EXISTS (
         SELECT 1 FROM wallet_transactions wt
         WHERE wt.orderId = o.orderId AND wt.type = 'credit'
       )
     ORDER BY o.createdAt`,
    [normalizedEmail]
  );

  for (const order of orders) {
    await creditDeliveredOrder({
      orderId: order.orderId,
      customerEmail: order.customerEmail,
      amount: order.cashbackReward,
    });
  }
  return getWalletSummary(userId);
};

export const adjustWalletBalance = async (userId, amount, note = 'Admin wallet adjustment', expectedBalance) => {
  const adjustment = Number(amount);
  if (!Number.isFinite(adjustment) || adjustment === 0) {
    const error = new Error('Adjustment amount must be a non-zero number');
    error.statusCode = 400;
    throw error;
  }

  const type = adjustment > 0 ? 'credit' : 'debit';
  const absoluteAmount = Math.abs(adjustment);
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [users] = await connection.execute(
      'SELECT cashbackBalance FROM users WHERE id = ? LIMIT 1 FOR UPDATE',
      [String(userId)]
    );
    if (!users[0]) {
      const error = new Error('Customer not found');
      error.statusCode = 404;
      throw error;
    }

    const currentBalance = Number(users[0].cashbackBalance) || 0;
    if (expectedBalance !== undefined && currentBalance !== expectedBalance) {
      throw Object.assign(new Error('Balance changed. Close the editor and reopen it to review the latest amount.'), { statusCode: 409 });
    }
    if (type === 'debit' && currentBalance < absoluteAmount) {
      const error = new Error('Adjustment cannot exceed the available wallet balance');
      error.statusCode = 400;
      throw error;
    }

    await connection.execute(
      `UPDATE users
       SET cashbackBalance = cashbackBalance + ?,
           usedCashback = usedCashback + ?
       WHERE id = ?`,
      [adjustment, expectedBalance === undefined && type === 'debit' ? absoluteAmount : 0, String(userId)]
    );
    await connection.execute(
      `INSERT INTO wallet_transactions
        (id, userId, orderId, type, amount, description)
       VALUES (?, ?, NULL, ?, ?, ?)`,
      [
        randomBytes(12).toString('hex'),
        String(userId),
        type,
        absoluteAmount,
        String(note).trim().slice(0, 255) || 'Admin wallet adjustment',
      ]
    );

    const [updatedUsers] = await connection.execute(
      'SELECT id, name, email, cashbackBalance FROM users WHERE id = ? LIMIT 1',
      [String(userId)]
    );
    await connection.commit();
    return {
      user: {
        _id: updatedUsers[0].id,
        name: updatedUsers[0].name,
        email: updatedUsers[0].email,
        cashbackBalance: Number(updatedUsers[0].cashbackBalance) || 0,
      },
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const getRecentWalletTransactions = async (limit = 100) => {
  const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 100, 1), 250);
  const [rows] = await query(
    `SELECT wt.id, wt.orderId, wt.type, wt.amount, wt.description, wt.createdAt,
            u.name AS customerName, u.email AS customerEmail
     FROM wallet_transactions wt
     JOIN users u ON u.id = wt.userId
     ORDER BY wt.createdAt DESC LIMIT ?`,
    [safeLimit]
  );
  return rows.map(mapTransaction);
};

export default {
  getCashbackPerDeliveredOrder,
  getWalletSummary,
  creditDeliveredOrder,
  creditEligibleDeliveredOrders,
  adjustWalletBalance,
  getRecentWalletTransactions,
};
