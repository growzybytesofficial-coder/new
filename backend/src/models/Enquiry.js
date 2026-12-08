import { randomBytes } from 'crypto';
import { getPool, query } from '../config/db.js';

const mapEnquiry = (row) => ({
  ...row,
  _id: row.id,
  needCallback: Boolean(row.needCallback),
  bulkPricing: Boolean(row.bulkPricing),
});

export const find = async () => {
  const [rows] = await query('SELECT * FROM enquiries ORDER BY createdAt DESC');
  return rows.map(mapEnquiry);
};

export const findById = async (id) => {
  const [rows] = await query(
    'SELECT * FROM enquiries WHERE id = ? OR enquiryId = ? LIMIT 1',
    [String(id), String(id)]
  );
  return rows[0] ? mapEnquiry(rows[0]) : null;
};

export const create = async (data) => {
  const id = randomBytes(12).toString('hex');
  await query(
    `INSERT INTO enquiries
      (id, enquiryId, name, email, phone, city, subject, inquiryType, message,
       needCallback, bulkPricing, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      data.enquiryId,
      data.name,
      data.email,
      data.phone,
      data.city || '',
      data.subject || 'General Inquiry',
      data.inquiryType || 'Product Inquiry',
      data.message,
      data.needCallback ? 1 : 0,
      data.bulkPricing ? 1 : 0,
      data.status || 'New',
    ]
  );
  return findById(id);
};

export const upsertMany = async (enquiries) => {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const savedEnquiries = [];
    for (const enquiry of enquiries) {
      await connection.execute(
        `INSERT INTO enquiries
          (id, enquiryId, name, email, phone, city, subject, inquiryType, message,
           needCallback, bulkPricing, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           email = VALUES(email),
           phone = VALUES(phone),
           city = VALUES(city),
           subject = VALUES(subject),
           inquiryType = VALUES(inquiryType),
           message = VALUES(message),
           needCallback = VALUES(needCallback),
           bulkPricing = VALUES(bulkPricing),
           status = VALUES(status)`,
        [
          randomBytes(12).toString('hex'),
          enquiry.enquiryId,
          enquiry.name,
          enquiry.email,
          enquiry.phone,
          enquiry.city,
          enquiry.subject,
          enquiry.inquiryType,
          enquiry.message,
          enquiry.needCallback ? 1 : 0,
          enquiry.bulkPricing ? 1 : 0,
          enquiry.status,
        ]
      );
      const [rows] = await connection.execute(
        'SELECT * FROM enquiries WHERE enquiryId = ? LIMIT 1',
        [enquiry.enquiryId]
      );
      savedEnquiries.push(mapEnquiry(rows[0]));
    }
    await connection.commit();
    return savedEnquiries;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const updateStatus = async (id, status) => {
  await query(
    'UPDATE enquiries SET status = ? WHERE id = ? OR enquiryId = ?',
    [status, String(id), String(id)]
  );
  return findById(id);
};

export const deleteById = async (id) => {
  const [result] = await query(
    'DELETE FROM enquiries WHERE id = ? OR enquiryId = ?',
    [String(id), String(id)]
  );
  return result.affectedRows > 0;
};

export default { find, findById, create, upsertMany, updateStatus, deleteById };
