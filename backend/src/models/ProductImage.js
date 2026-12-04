import { randomBytes } from 'crypto';
import { query } from '../config/db.js';

const mapProductImage = (row) => ({ ...row, _id: row.id });

export const find = async () => {
  const [rows] = await query('SELECT * FROM product_images ORDER BY createdAt DESC');
  return rows.map(mapProductImage);
};

export const upsertByProductSlug = async (productSlug, imageUrl) => {
  await query(
    `INSERT INTO product_images (id, productSlug, imageUrl)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE imageUrl = VALUES(imageUrl), updatedAt = CURRENT_TIMESTAMP`,
    [randomBytes(12).toString('hex'), productSlug, imageUrl]
  );
  const [rows] = await query(
    'SELECT * FROM product_images WHERE productSlug = ? LIMIT 1',
    [productSlug]
  );
  return rows[0] ? mapProductImage(rows[0]) : null;
};

export const deleteByProductSlug = async (productSlug) => {
  await query('DELETE FROM product_images WHERE productSlug = ?', [productSlug]);
};

export default { find, upsertByProductSlug, deleteByProductSlug };
