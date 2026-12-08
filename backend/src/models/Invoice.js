import { randomBytes } from 'crypto';
import { getPool, query } from '../config/db.js';

const mapInvoice = (row) => {
  let data = {};
  try {
    data = typeof row.data === 'string' ? JSON.parse(row.data) : row.data || {};
  } catch {
    data = {};
  }
  return {
    ...data,
    id: row.id,
    _id: row.id,
    invoiceNumber: row.invoiceNumber,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
};

export const findAll = async () => {
  const [rows] = await query('SELECT * FROM saved_invoices ORDER BY updatedAt DESC');
  return rows.map(mapInvoice);
};

export const findById = async (id) => {
  const [rows] = await query(
    'SELECT * FROM saved_invoices WHERE id = ? OR invoiceNumber = ? LIMIT 1',
    [String(id), String(id)]
  );
  return rows[0] ? mapInvoice(rows[0]) : null;
};

export const upsert = async (data) => {
  const existing = await findById(data.invoiceNumber);
  const id = existing?._id || randomBytes(12).toString('hex');
  await query(
    `INSERT INTO saved_invoices (id, invoiceNumber, status, data)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE status = VALUES(status), data = VALUES(data)`,
    [id, data.invoiceNumber, data.status || 'saved', JSON.stringify(data)]
  );
  return findById(data.invoiceNumber);
};

export const upsertMany = async (invoices) => {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const savedInvoices = [];
    for (const invoice of invoices) {
      await connection.execute(
        `INSERT INTO saved_invoices (id, invoiceNumber, status, data)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status), data = VALUES(data)`,
        [
          randomBytes(12).toString('hex'),
          invoice.invoiceNumber,
          invoice.status || 'saved',
          JSON.stringify(invoice),
        ]
      );
      const [rows] = await connection.execute(
        'SELECT * FROM saved_invoices WHERE invoiceNumber = ? LIMIT 1',
        [invoice.invoiceNumber]
      );
      savedInvoices.push(mapInvoice(rows[0]));
    }
    await connection.commit();
    return savedInvoices;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const updateById = async (id, data) => {
  const existing = await findById(id);
  if (!existing) return null;
  await query(
    'UPDATE saved_invoices SET invoiceNumber = ?, status = ?, data = ? WHERE id = ?',
    [data.invoiceNumber, data.status || 'saved', JSON.stringify(data), existing._id]
  );
  return findById(existing._id);
};

export const deleteById = async (id) => {
  const [result] = await query(
    'DELETE FROM saved_invoices WHERE id = ? OR invoiceNumber = ?',
    [String(id), String(id)]
  );
  return result.affectedRows > 0;
};

export default { findAll, findById, upsert, upsertMany, updateById, deleteById };
