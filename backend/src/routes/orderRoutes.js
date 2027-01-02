import { readBilling } from '../../../shared/billing.mjs';
import billRoutes from './billRoutes.js';
import { checkCoupon, MIN_ORDER, minimumLabel, PROCESSING_FEE, orderTotalWithFee } from '../../../shared/orderPolicy.mjs';
import { inclusiveOrderItems, storeGstRate } from '../../../shared/invoiceTax.mjs';
import { stockIssue } from '../../../shared/cartStock.mjs';
import express from 'express';
import jwt from 'jsonwebtoken';
import Order from '../models/Order.js';
import { protect, customerOnly } from '../middleware/authMiddleware.js';
import { requireAdminPermission } from '../middleware/adminMiddleware.js';
import { getOrderableProducts } from './productRoutes.js';
import Wallet from '../models/Wallet.js';
import { query } from '../config/db.js';
import { calculateProductPricing } from '../utils/productPricing.js';
import { normalizeOrderImportStatus } from '../../../shared/orderImport.mjs';

const router = express.Router();
router.use(billRoutes);

// Protect administrative order operations with an admin_users session.
const protectAdminRoute = (level = 'view', moduleId = 'orders') => (
  (req, res, next) => protect(req, res, () => requireAdminPermission(moduleId, level)(req, res, next))
);

// One database snapshot, independent of the orders table's status filter.
router.get('/customer-rankings', protectAdminRoute('view'), requireAdminPermission('customers', 'view'), async (req, res, next) => {
  try {
    const [records] = await query(`
      SELECT 'customer' AS kind, id AS _id, name, email, phone, companyName,
        UNIX_TIMESTAMP(users.createdAt) * 1000 AS createdAt, NULL AS orderId, NULL AS status,
        NULL AS totalAmount, UNIX_TIMESTAMP() * 1000 AS asOf, m.message AS profileMessage FROM users LEFT JOIN customer_messages m ON m.customerId = users.id
      UNION ALL
      SELECT 'order', id, customerName, customerEmail, customerPhone, NULL,
        UNIX_TIMESTAMP(createdAt) * 1000, orderId, status, totalAmount, UNIX_TIMESTAMP() * 1000, NULL FROM orders
    `);
    res.set('Cache-Control', 'private, no-store').json({ success: true, records });
  } catch (error) {
    next(error);
  }
});

router.put('/customer-message/:id', protectAdminRoute('view'), requireAdminPermission('customers', 'manage'), async (req, res, next) => {
  try {
    const message = req.body?.message
    if (typeof message !== 'string' || message.length > 500) return res.status(400).json({ success: false })
    if (message.trim()) {
      await query('INSERT INTO customer_messages (customerId, message) VALUES (?, ?) ON DUPLICATE KEY UPDATE message = VALUES(message)', [req.params.id, message.trim()])
    } else {
      await query('DELETE FROM customer_messages WHERE customerId = ?', [req.params.id])
    }
    res.json({ success: true })
  } catch (error) { next(error) }
})

export const calculateVerifiedOrder = async ({ items, couponApplied, submittedTotal, paymentMethod }) => {
  const products = await getOrderableProducts();
  const [stateRows] = await query('SELECT state FROM admin_state WHERE id = 1 LIMIT 1');
  const state = stateRows.length
    ? (typeof stateRows[0].state === 'string' ? JSON.parse(stateRows[0].state) : stateRows[0].state)
    : {};
  if (state?.storeSettings?.maintenanceMode || (paymentMethod === 'COD' && state?.storeSettings?.codEnabled === false)) {
    const error = new Error(state.storeSettings.maintenanceMode ? 'Store temporarily unavailable.' : 'Cash on delivery is disabled.');
    error.statusCode = 409;
    throw error;
  }
  const gstRate = storeGstRate(state?.storeSettings?.gstRate);
  const quantities = new Map();
  const verifiedItems = items.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      const error = new Error(`Cart item ${index + 1} is invalid.`);
      error.statusCode = 400;
      throw error;
    }

    const slug = String(item.productSlug || '');
    const product = products.find((entry) => entry.slug === slug || String(entry.id) === slug);
    const qty = Number(item.qty);
    const label = product?.name || String(item.name || item.sku || slug || 'Product').slice(0, 120);
    const requested = (quantities.get(product?.id) || 0) + qty;
    const reason = stockIssue(product, requested);
    if (!Number.isSafeInteger(qty) || qty < 1 || reason) {
      const error = new Error(`${label}: ${!Number.isSafeInteger(qty) || qty < 1 ? 'Invalid quantity' : reason}`);
      error.statusCode = 409;
      throw error;
    }
    quantities.set(product.id, requested);
    const pricing = calculateProductPricing(product, qty);
    return {
      productSlug: product.slug,
      name: product.name,
      sku: product.sku || 'N/A',
      qty,
      price: pricing.unitPrice,
      originalPrice: pricing.basePrice,
      bulkPricingTier: pricing.tier,
      productId: product.id,
      hsn: product.hsn || product.hsnCode || '',
      grossAmount: pricing.grossAmount,
      cashbackPerUnit: pricing.cashbackPerUnit,
      instantCashback: pricing.instantCashback,
      lineTotal: pricing.lineTotal,
    };
  });

  const subtotal = verifiedItems.reduce((sum, item) => sum + Math.round(item.lineTotal * 100), 0) / 100;
  if (subtotal < MIN_ORDER) throw Object.assign(new Error(minimumLabel), { statusCode: 400 });
  const hasProductCashback = verifiedItems.some((item) => item.bulkPricingTier?.type === 'cashback');
  let discount = 0;
  if (couponApplied) {
    const coupon = (Array.isArray(state?.coupons) ? state.coupons : []).find((entry) => (
      String(entry?.code || '').trim().toUpperCase() === String(couponApplied).trim().toUpperCase()
    ));
    const result = checkCoupon(coupon, subtotal);
    if (!result.valid) throw Object.assign(new Error(result.message), { statusCode: 409 });
    discount = result.discount;
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const expectedTotal = orderTotalWithFee(discountedSubtotal);
  if (Math.abs(expectedTotal - Number(submittedTotal)) > 0.02) {
    const error = new Error('Cart prices changed. Refresh your cart and review the total before paying.');
    error.statusCode = 409;
    throw error;
  }

  return {
    items: inclusiveOrderItems(verifiedItems, discount, gstRate, state?.storeSettings),
    totalAmount: expectedTotal,
    processingFee: PROCESSING_FEE,
    gstRate,
    hasProductCashback,
  };
};

// GET /api/orders/my-orders - Get current logged-in customer's orders
router.get('/my-orders', protect, customerOnly, async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  try {
    const email = req.user.email?.trim();
    if (!email) return res.status(403).json({ success: false, message: 'Account email required.' });
    const orders = await Order.find({ customerEmail: email });
    const [messages] = await query('SELECT message FROM customer_messages WHERE customerId = ?', [req.user.id]);
    // Sort orders by newest first
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.status(200).json({
      success: true,
      profileMessage: messages[0]?.message || '',
      asOf: Date.now(),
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
router.post('/', protect, customerOnly, async (req, res) => {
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
      useWallet = false,
    } = req.body;
    if (!['COD', 'Wallet'].includes(paymentMethod ?? 'COD') || (paymentMethod === 'Wallet' && useWallet !== true)) {
      return res.status(400).json({ success: false, message: 'Use Cashfree checkout for online payments.' });
    }
    const billingAddress = readBilling(req.body.billingAddress);

    if (String(req.user.email || '').trim().toLowerCase() !== String(customerEmail || '').trim().toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: 'Use the email address linked to your signed-in customer account.',
      });
    }

    const phoneDigits = String(customerPhone || '').replace(/\D/g, '');
    const alternatePhoneDigits = String(alternatePhone || '').replace(/\D/g, '');
    if (!String(customerName || '').trim() || !String(customerEmail || '').trim() ||
      phoneDigits.length < 10 || phoneDigits.length > 15 ||
      (alternatePhoneDigits && (alternatePhoneDigits.length < 10 || alternatePhoneDigits.length > 15)) ||
      !String(shippingAddress || '').trim() || !/^\d{6}$/.test(String(shippingPincode || '').trim()) ||
      !String(shippingArea || '').trim() || String(shippingArea).length > 150 ||
      !String(shippingState || '').trim() || String(shippingState).length > 100 ||
      String(nearestLandmark || '').length > 255 ||
      !Array.isArray(items) || items.length === 0 || items.length > 100 ||
      typeof whatsappOptIn !== 'boolean' ||
      typeof useWallet !== 'boolean' ||
      !Number.isFinite(Number(totalAmount)) || Number(totalAmount) <= 0 ||
      (couponApplied !== undefined && couponApplied !== null &&
        (typeof couponApplied !== 'string' || couponApplied.length > 128))) {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid checkout fields.',
      });
    }

    const verified = await calculateVerifiedOrder({
      items,
      couponApplied,
      submittedTotal: totalAmount,
      paymentMethod: paymentMethod || 'COD',
    });
    const orderItems = verified.items;
    const orderTotal = verified.totalAmount;
    let walletUserId = null;
    const cashbackReward = verified.hasProductCashback
      ? 0
      : await Wallet.getCashbackPerDeliveredOrder();
    if (useWallet) {
      if (req.authType !== 'customer') {
        return res.status(401).json({
          success: false,
          message: 'Sign in to your customer account to use wallet balance.',
        });
      }
      if (String(req.user.email).trim().toLowerCase() !== String(customerEmail).trim().toLowerCase()) {
        return res.status(403).json({
          success: false,
          message: 'Use the same email address as your signed-in account to redeem wallet balance.',
        });
      }

      walletUserId = req.user.id;
    }

    // Generate unique human-readable order ID: JIT-XXXXX
    const orderId = `JIT-${Math.floor(10000 + Math.random() * 90000)}`;

    const newOrder = await Order.create({
      orderId,
      customerName,
      customerEmail: String(req.user.email).trim().toLowerCase(),
      customerPhone,
      alternatePhone: String(alternatePhone || '').trim() || null,
      billingAddress,
      companyName: (String(req.body.companyName || '').trim() || String(req.user.companyName || '').trim()).slice(0, 255),
      shippingAddress: String(shippingAddress).trim(),
      nearestLandmark: String(nearestLandmark || '').trim() || null,
      shippingArea: String(shippingArea).trim(),
      shippingState: String(shippingState).trim(),
      shippingPincode: String(shippingPincode).trim(),
      items: orderItems,
      totalAmount: orderTotal,
      processingFee: verified.processingFee,
      gstRate: verified.gstRate,
      paymentMethod: paymentMethod || 'COD',
      couponApplied: couponApplied ? couponApplied.trim().toUpperCase() : null,
      whatsappOptIn,
      walletUserId,
      cashbackReward,
      status: 'Pending',
    });

    res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      order: newOrder,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to place order. Please try again.',
      error: error.message,
    });
  }
});

// GET /api/orders - Get all orders (Admin only)
router.get('/', protectAdminRoute('view'), async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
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

router.post('/import', protectAdminRoute('manage'), async (req, res) => {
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
    const processingFee = Number(row?.processingFee ?? row?.processing_fee ?? 0);
    const requestedStatus = row?.status ?? row?.order_status;
    const status = requestedStatus == null || String(requestedStatus).trim() === ''
      ? 'Pending'
      : normalizeOrderImportStatus(requestedStatus);
    if (!row || typeof row !== 'object' || Array.isArray(row) ||
      !String(orderId || '').trim() || String(orderId).length > 64 ||
      !Number.isFinite(processingFee) || processingFee < 0 || processingFee > totalAmount ||
      !Array.isArray(row.items) || !Number.isFinite(totalAmount) || totalAmount < 0 ||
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
    if (!status) {
      return res.status(400).json({
        success: false,
        message: `orders[${index}].status is unsupported. Use Pending, Processing, Shipped, Delivered, Cancelled, or Returned.`,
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
      processingFee,
      totalAmount,
      status,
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

router.put('/:id/details', protectAdminRoute('manage'), async (req, res) => {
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
router.put('/:id/status', protectAdminRoute('manage'), async (req, res) => {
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

    if (status === 'Delivered') {
      await Wallet.creditDeliveredOrder({
        orderId: order.orderId,
        customerEmail: order.customerEmail,
        amount: order.cashbackReward,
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
router.delete('/:id', protectAdminRoute('manage'), async (req, res) => {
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
router.post('/invoice/email', protectAdminRoute('manage', 'invoices'), async (req, res) => {
  try {
    const { to, customerName, invoiceNumber, totalAmount, invoiceTotal, walletUsed, items } = req.body;
    const walletApplied = Math.max(0, Number(walletUsed) || 0);
    const processingFee = Math.max(0, Number(req.body.processingFee) || 0);
    const orderTotal = Math.max(0, Number(invoiceTotal) || Number(totalAmount) + walletApplied);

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
      text: `Hello ${customerName || 'Customer'},\n\nPlease find details for Tax Invoice #${invoiceNumber || 'INV'}. ${processingFee ? "Plateform Fess: ₹" + processingFee + ". " : ""}Order total: ₹${orderTotal}.${walletApplied > 0 ? ` Wallet applied: ₹${walletApplied}.` : ''} Final amount due: ₹${totalAmount}.\n\nThank you for choosing IT SAATHI.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #0066cc;">IT SAATHI - Tax Invoice</h2>
          <p>Hello <strong>${customerName || 'Customer'}</strong>,</p>
          <p>Your invoice <strong>#${invoiceNumber || 'INV'}</strong> has been processed.</p>
          ${processingFee ? `<p><strong>Plateform Fess:</strong> ₹${processingFee}</p>` : ""}
          <p><strong>Order total:</strong> ₹${orderTotal}</p>
          ${walletApplied > 0 ? `<p><strong>Wallet applied:</strong> -₹${walletApplied}</p>` : ''}
          <p><strong>Final amount due:</strong> ₹${totalAmount}</p>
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
