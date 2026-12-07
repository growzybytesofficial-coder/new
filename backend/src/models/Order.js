import { randomBytes } from 'crypto';
import { query } from '../config/db.js';

const parseItems = (items) => {
  if (Array.isArray(items)) return items;
  if (typeof items !== 'string') return [];
  try {
    const parsed = JSON.parse(items);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const mapOrder = (row) => ({
  ...row,
  _id: row.id,
  items: parseItems(row.items),
  totalAmount: Number(row.totalAmount),
});

export const find = async ({ customerEmail } = {}) => {
  const [rows] = customerEmail
    ? await query('SELECT * FROM orders WHERE LOWER(customerEmail) = ? ORDER BY createdAt DESC', [String(customerEmail).trim().toLowerCase()])
    : await query('SELECT * FROM orders ORDER BY createdAt DESC');
  return rows.map(mapOrder);
};

export const findById = async (id) => {
  const [rows] = await query(
    'SELECT * FROM orders WHERE id = ? OR orderId = ? LIMIT 1',
    [String(id), String(id)]
  );
  return rows[0] ? mapOrder(rows[0]) : null;
};

export const create = async (data) => {
  const id = randomBytes(12).toString('hex');
  await query(
    `INSERT INTO orders
      (id, orderId, customerName, customerEmail, customerPhone, shippingAddress,
       items, totalAmount, status, paymentMethod)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      data.orderId,
      data.customerName,
      data.customerEmail,
      data.customerPhone,
      data.shippingAddress,
      JSON.stringify(data.items),
      Number(data.totalAmount),
      data.status || 'Pending',
      data.paymentMethod || 'COD',
    ]
  );
  return findById(id);
};

export const updateStatus = async (id, status) => {
  await query(
    'UPDATE orders SET status = ? WHERE id = ? OR orderId = ?',
    [status, String(id), String(id)]
  );
  return findById(id);
};

export const deleteById = async (id) => {
  const [result] = await query(
    'DELETE FROM orders WHERE id = ? OR orderId = ?',
    [String(id), String(id)]
  );
  return result.affectedRows > 0;
};

export default { find, findById, create, updateStatus, deleteById };
