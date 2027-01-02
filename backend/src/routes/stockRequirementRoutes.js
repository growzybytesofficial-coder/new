import { isProductOutOfStock } from '../../../shared/cartStock.mjs';
import express from 'express';
import { randomBytes } from 'crypto';
import { query } from '../config/db.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireAdminPermission } from '../middleware/adminMiddleware.js';
import { findSharedProductById } from './productRoutes.js';

const router = express.Router();
const allowedStatuses = new Set(['New', 'Contacted', 'Restocked', 'Closed']);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^[+0-9()\-\s]{7,32}$/;

router.post('/', async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body
    : {};
  const productId = String(body.productId || '').trim();
  const customerName = String(body.name || '').trim();
  const customerEmail = String(body.email || '').trim().toLowerCase();
  const customerPhone = String(body.phone || '').trim();
  const quantity = Number(body.quantity);
  const notes = String(body.notes || '').trim();

  if (!productId || productId.length > 191 ||
    !customerName || customerName.length > 255 ||
    !emailPattern.test(customerEmail) || customerEmail.length > 254 ||
    !phonePattern.test(customerPhone) ||
    !Number.isInteger(quantity) || quantity < 1 || quantity > 100000 ||
    notes.length > 2000) {
    return res.status(400).json({
      success: false,
      message: 'Provide valid name, email, phone, product and requested quantity.',
    });
  }

  try {
    const product = await findSharedProductById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Requested product was not found.' });
    }

    const isActive = ![false, 0, '0', 'false'].includes(
      typeof product.isActive === 'string' ? product.isActive.toLowerCase() : product.isActive
    );
    if (isActive && Number(product.stock) > 0 && !isProductOutOfStock(product)) {
      return res.status(409).json({
        success: false,
        message: 'This product is currently available. Refresh the page to check stock.',
      });
    }

    const id = randomBytes(12).toString('hex');
    await query(
      `INSERT INTO stock_requirements
        (id, productId, productName, productSku, productSlug, customerName,
         customerEmail, customerPhone, quantity, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New')`,
      [
        id,
        String(product.id),
        String(product.name || ''),
        String(product.sku || ''),
        String(product.slug || ''),
        customerName,
        customerEmail,
        customerPhone,
        quantity,
        notes || null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Your restock request has been sent to our team.',
      requestId: id,
    });
  } catch (error) {
    console.error('Unable to save stock requirement:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Could not save your request. Please try again.',
    });
  }
});

router.get('/', protect, requireAdminPermission('stock_requirements', 'view'), async (req, res) => {
  try {
    const [requests] = await query(
      `SELECT id, productId, productName, productSku, productSlug,
              customerName, customerEmail, customerPhone, quantity, notes,
              status, createdAt, updatedAt
       FROM stock_requirements
       ORDER BY createdAt DESC`
    );
    return res.status(200).json({ success: true, requests });
  } catch (error) {
    console.error('Unable to load stock requirements:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Could not load stock requirement requests.',
    });
  }
});

router.patch('/:id/status', protect, requireAdminPermission('stock_requirements', 'manage'), async (req, res) => {
  const status = String(req.body?.status || '');
  if (!allowedStatuses.has(status)) {
    return res.status(400).json({
      success: false,
      message: 'Status must be New, Contacted, Restocked, or Closed.',
    });
  }

  try {
    const [result] = await query(
      'UPDATE stock_requirements SET status = ? WHERE id = ?',
      [status, req.params.id]
    );
    if (!result.affectedRows) {
      const [existing] = await query(
        'SELECT id FROM stock_requirements WHERE id = ? LIMIT 1',
        [req.params.id]
      );
      if (!existing.length) {
        return res.status(404).json({ success: false, message: 'Stock requirement request not found.' });
      }
    }

    const [rows] = await query(
      `SELECT id, productId, productName, productSku, productSlug,
              customerName, customerEmail, customerPhone, quantity, notes,
              status, createdAt, updatedAt
       FROM stock_requirements WHERE id = ? LIMIT 1`,
      [req.params.id]
    );
    return res.status(200).json({ success: true, request: rows[0] });
  } catch (error) {
    console.error('Unable to update stock requirement:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Could not update request status.',
    });
  }
});

export default router;
