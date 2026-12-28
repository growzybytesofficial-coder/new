import express from 'express';
import multer from 'multer';
import { query } from '../config/db.js';
import { protect, customerOnly } from '../middleware/authMiddleware.js';
import { requireAdminPermission } from '../middleware/adminMiddleware.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 2, fieldSize: 1024 },
}).single('bill');

function parseUpload(req, res, next) {
  upload(req, res, error => {
    if (!error) return next();
    return res.status(400).json({ message: 'Select one bill up to 5 MB.' });
  });
}

function fileType(data) {
  if (data.subarray(0, 5).toString() === '%PDF-' && data.includes('%%EOF')) return 'application/pdf';
  if (data.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return 'image/jpeg';
  if (data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  return null;
}

router.put('/:id/bill', protect, requireAdminPermission('orders', 'manage'), parseUpload, asyncHandler(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email || !name || name.length > 120) return res.status(400).json({ message: 'Bill name and order email are required.' });
  const id = req.params.id;
  if (req.file) {
    const type = fileType(req.file.buffer);
    if (!type) return res.status(400).json({ message: 'Choose a PDF, JPG or PNG bill.' });
    await query(
      `INSERT INTO order_bills (orderKey, ownerEmail, billName, mediaType, fileData)
       SELECT id, LOWER(TRIM(customerEmail)), ?, ?, ? FROM orders WHERE id = ? AND LOWER(TRIM(customerEmail)) = ?
       ON DUPLICATE KEY UPDATE ownerEmail = VALUES(ownerEmail), billName = VALUES(billName),
       mediaType = VALUES(mediaType), fileData = VALUES(fileData), updatedAt = CURRENT_TIMESTAMP`,
      [name, type, req.file.buffer, id, email]
    );
  } else {
    await query(`UPDATE order_bills b JOIN orders o ON o.id = b.orderKey
      SET b.billName = ? WHERE b.orderKey = ? AND b.ownerEmail = ? AND LOWER(TRIM(o.customerEmail)) = b.ownerEmail`, [name, id, email]);
  }
  const [rows] = await query(`SELECT b.billName, b.mediaType AS billType, b.updatedAt AS billUpdatedAt
    FROM order_bills b JOIN orders o ON o.id = b.orderKey
    WHERE b.orderKey = ? AND b.ownerEmail = ? AND LOWER(TRIM(o.customerEmail)) = b.ownerEmail`, [id, email]);
  if (!rows.length) return res.status(409).json({ message: 'Check the order and attach a bill file.' });
  res.json({ success: true, bill: rows[0] });
}));

const download = asyncHandler(async (req, res) => {
  const customer = req.authType === 'customer';
  const email = req.user.email?.trim().toLowerCase();
  if (customer && !email) return res.sendStatus(403);
  const [rows] = await query(`SELECT b.fileData, b.mediaType FROM order_bills b
    JOIN orders o ON b.orderKey = o.id AND b.ownerEmail = LOWER(TRIM(o.customerEmail))
    WHERE b.orderKey = ?` + (customer ? ' AND b.ownerEmail = ?' : ''), customer ? [req.params.id, email] : [req.params.id]);
  if (!rows.length) return res.status(404).json({ message: 'Bill unavailable.' });
  res.set({ 'Cache-Control': 'private, no-store', 'Content-Disposition': 'attachment',
    'X-Content-Type-Options': 'nosniff', 'Content-Type': rows[0].mediaType });
  res.send(rows[0].fileData);
});
router.get('/:id/bill', protect, customerOnly, download);
router.get('/:id/admin-bill', protect, requireAdminPermission('orders', 'manage'), download);
export default router;
