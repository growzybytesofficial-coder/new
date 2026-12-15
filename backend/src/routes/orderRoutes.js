import express from 'express';
import jwt from 'jsonwebtoken';
import Order from '../models/Order.js';
import { protect, customerOnly } from '../middleware/authMiddleware.js';
import { adminOrManager } from '../middleware/adminMiddleware.js';

const router = express.Router();

// Protect administrative order operations with an admin_users session.
const protectAdminRoute = async (req, res, next) => {
  return protect(req, res, () => {
    adminOrManager(req, res, next);
  });
};

// GET /api/orders/my-orders - Get current logged-in customer's orders
router.get('/my-orders', protect, customerOnly, async (req, res) => {
  try {
    const email = req.user.email;
    const orders = await Order.find({ customerEmail: email });
    // Sort orders by newest first
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch your orders.',
      error: error.message,
    });
  }
});

// POST /api/orders - Create a new order
router.post('/', async (req, res) => {
  try {
    const {
      customerName,
      customerEmail,
      customerPhone,
      alternatePhone = '',
      shippingAddress,
      nearestLandmark = '',
      shippingArea,
      shippingState,
      shippingPincode,
      items,
      totalAmount,
      paymentMethod,
      couponApplied,
      whatsappOptIn = false,
    } = req.body;

    const phoneDigits = String(customerPhone || '').replace(/\D/g, '');
    const alternatePhoneDigits = String(alternatePhone || '').replace(/\D/g, '');
    if (!String(customerName || '').trim() || !String(customerEmail || '').trim() ||
      phoneDigits.length < 10 || phoneDigits.length > 15 ||
      (alternatePhoneDigits && (alternatePhoneDigits.length < 10 || alternatePhoneDigits.length > 15)) ||
      !String(shippingAddress || '').trim() || !/^\d{6}$/.test(String(shippingPincode || '').trim()) ||
      !String(shippingArea || '').trim() || String(shippingArea).length > 150 ||
      !String(shippingState || '').trim() || String(shippingState).length > 100 ||
      String(nearestLandmark || '').length > 255 ||
      !items || !items.length ||
      typeof whatsappOptIn !== 'boolean' ||
      !totalAmount || (couponApplied !== undefined && couponApplied !== null &&
        (typeof couponApplied !== 'string' || couponApplied.length > 128))) {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid checkout fields.',
      });
    }

    // Generate unique human-readable order ID: JIT-XXXXX
    const orderId = `JIT-${Math.floor(10000 + Math.random() * 90000)}`;

    const newOrder = await Order.create({
      orderId,
      customerName,
      customerEmail: String(customerEmail).trim().toLowerCase(),
      customerPhone,
      alternatePhone: String(alternatePhone || '').trim() || null,
      shippingAddress: String(shippingAddress).trim(),
      nearestLandmark: String(nearestLandmark || '').trim() || null,
      shippingArea: String(shippingArea).trim(),
      shippingState: String(shippingState).trim(),
      shippingPincode: String(shippingPincode).trim(),
      items,
      totalAmount,
      paymentMethod: paymentMethod || 'COD',
      couponApplied: couponApplied ? couponApplied.trim().toUpperCase() : null,
      whatsappOptIn,
      status: 'Pending',
    });

    res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      order: newOrder,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to place order. Please try again.',
      error: error.message,
    });
  }
});

// GET /api/orders - Get all orders (Admin only)
router.get('/', protectAdminRoute, async (req, res) => {
  try {
    const orders = await Order.find({});
    // Sort orders by newest first
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders.',
      error: error.message,
    });
  }
});

router.post('/import', protectAdminRoute, async (req, res) => {
  const input = req.body?.orders;
  if (!Array.isArray(input) || input.length === 0 || input.length > 1000) {
    return res.status(400).json({
      success: false,
      message: 'orders must be a non-empty array of at most 1000 records',
    });
  }

  const allowedStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'];
  const orders = [];
  for (let index = 0; index < input.length; index += 1) {
    const row = input[index];
    const orderId = row?.orderId ?? row?.order_id;
    const totalAmount = Number(row?.totalAmount ?? row?.total_amount);
    if (!row || typeof row !== 'object' || Array.isArray(row) ||
      !String(orderId || '').trim() || String(orderId).length > 64 ||
      !Array.isArray(row.items) || !Number.isFinite(totalAmount) || totalAmount < 0 ||
      (row.status !== undefined && !allowedStatuses.includes(row.status)) ||
      (row.couponApplied !== undefined && row.couponApplied !== null &&
        (typeof row.couponApplied !== 'string' || row.couponApplied.length > 128)) ||
      ((row.shippingPincode ?? row.shipping_pincode) &&
        !/^\d{6}$/.test(String(row.shippingPincode ?? row.shipping_pincode))) ||
      (row.trackingNumber !== undefined && typeof row.trackingNumber !== 'string') ||
      (row.privateNote !== undefined && typeof row.privateNote !== 'string')) {
      return res.status(400).json({
        success: false,
        message: `orders[${index}] has invalid required fields`,
      });
    }

    orders.push({
      orderId: String(orderId).trim(),
      customerName: String(row.customerName ?? row.customer_name ?? ''),
      customerEmail: String(row.customerEmail ?? row.customer_email ?? '').trim().toLowerCase(),
      customerPhone: String(row.customerPhone ?? row.customer_phone ?? ''),
      alternatePhone: String(row.alternatePhone ?? row.alternate_phone ?? '') || null,
      shippingAddress: String(row.shippingAddress ?? row.shipping_address ?? ''),
      nearestLandmark: String(row.nearestLandmark ?? row.nearest_landmark ?? '') || null,
      shippingArea: String(row.shippingArea ?? row.shipping_area ?? ''),
      shippingState: String(row.shippingState ?? row.shipping_state ?? ''),
      shippingPincode: String(row.shippingPincode ?? row.shipping_pincode ?? ''),
      items: row.items,
      totalAmount,
      status: row.status || 'Pending',
      paymentMethod: String(row.paymentMethod ?? row.payment_method ?? 'COD'),
      couponApplied: row.couponApplied ?? row.coupon_applied ?? null,
      trackingNumber: row.trackingNumber || null,
      privateNote: row.privateNote || null,
    });
  }

  try {
    const savedOrders = await Order.upsertMany(orders);
    return res.status(200).json({ success: true, count: savedOrders.length, orders: savedOrders });
  } catch (error) {
    const conflict = error.code === 'ER_DUP_ENTRY';
    return res.status(conflict ? 409 : 500).json({
      success: false,
      message: conflict ? 'One or more order IDs conflict with existing records' : 'Failed to import orders',
      error: error.message,
    });
  }
});

router.put('/:id/details', protectAdminRoute, async (req, res) => {
  const { trackingNumber, privateNote } = req.body || {};
  if ((trackingNumber !== undefined && trackingNumber !== null &&
      (typeof trackingNumber !== 'string' || trackingNumber.length > 128)) ||
    (privateNote !== undefined && privateNote !== null && typeof privateNote !== 'string') ||
    (trackingNumber === undefined && privateNote === undefined)) {
    return res.status(400).json({
      success: false,
      message: 'Provide trackingNumber (up to 128 characters) and/or privateNote',
    });
  }
  try {
    const existing = await Order.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Order not found.' });
    const order = await Order.updateDetails(req.params.id, {
      trackingNumber: trackingNumber === undefined ? existing.trackingNumber : trackingNumber,
      privateNote: privateNote === undefined ? existing.privateNote : privateNote,
    });
    return res.status(200).json({ success: true, message: 'Order details updated successfully.', order });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update order details.',
      error: error.message,
    });
  }
});

// PUT /api/orders/:id/status - Update order status (Admin only)
router.put('/:id/status', protectAdminRoute, async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'];

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${allowedStatuses.join(', ')}`,
      });
    }

    const order = await Order.updateStatus(req.params.id, status);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order status updated successfully.',
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update order status.',
      error: error.message,
    });
  }
});

// DELETE /api/orders/:id - Cancel/Delete order (Admin only)
router.delete('/:id', protectAdminRoute, async (req, res) => {
  try {
    // Check if order exists
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    await Order.deleteById(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Order cancelled and deleted successfully.',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete order.',
      error: error.message,
    });
  }
});

// POST /api/orders/invoice/email - Send tax invoice via email
router.post('/invoice/email', protectAdminRoute, async (req, res) => {
  try {
    const { to, customerName, invoiceNumber, totalAmount, items } = req.body;

    if (!to) {
      return res.status(400).json({
        success: false,
        message: 'Recipient email address is required',
      });
    }

    const { sendEmail } = await import('../services/emailService.js');
    const itemsListHtml = Array.isArray(items)
      ? items.map(it => `<li>${it.name || it.description} - Qty: ${it.quantity || it.qty || 1} - ₹${it.total || it.price}</li>`).join('')
      : '';

    const emailResult = await sendEmail({
      to,
      subject: `IT SAATHI - Tax Invoice #${invoiceNumber || 'INV'}`,
      text: `Hello ${customerName || 'Customer'},\n\nPlease find details for Tax Invoice #${invoiceNumber || 'INV'}. Total Amount: ₹${totalAmount}.\n\nThank you for choosing IT SAATHI.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #0066cc;">IT SAATHI - Tax Invoice</h2>
          <p>Hello <strong>${customerName || 'Customer'}</strong>,</p>
          <p>Your invoice <strong>#${invoiceNumber || 'INV'}</strong> has been processed.</p>
          <p><strong>Total Amount:</strong> ₹${totalAmount}</p>
          ${itemsListHtml ? `<ul>${itemsListHtml}</ul>` : ''}
          <p>Thank you for partnering with IT SAATHI!</p>
        </div>
      `,
    });

    if (emailResult?.disabled) {
      return res.status(410).json({
        success: false,
        message: 'Email system is currently inactive.',
      });
    }
    if (emailResult?.error) {
      return res.status(500).json({
        success: false,
        message: 'Failed to send invoice email',
        error: emailResult.error,
      });
    }

    res.status(200).json({
      success: true,
      message: `Tax invoice emailed to ${to} successfully`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to send invoice email',
      error: error.message,
    });
  }
});

export default router;
