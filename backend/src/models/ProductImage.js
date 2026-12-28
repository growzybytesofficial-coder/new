import { randomBytes } from 'crypto';
import { query } from '../config/db.js';

const mapProductImage = (row) => ({ ...row, _id: row.id });

export const find = async () => {
  const [rows] = await query('SELECT * FROM product_images ORDER BY updatedAt DESC');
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

// Store the bytes and the new revision in a single atomic write.
export async function savePhoto(productId, file) {
  const revision = randomBytes(16).toString('hex');
  await query(
    `INSERT INTO product_photo_files (productId, revision, mediaType, photo)
     VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE
     revision = VALUES(revision), mediaType = VALUES(mediaType), photo = VALUES(photo)`,
    [productId, revision, file?.mimetype ?? null, file?.buffer ?? null]
  );
  return file ? '/api/products/photo/' + revision : null;
}

export default { find, upsertByProductSlug };
