import { readBilling } from '../../../shared/billing.mjs';
import express from 'express';
import { randomBytes } from 'crypto';
import Order from '../models/Order.js';
import { query } from '../config/db.js';
import { protect, customerOnly } from '../middleware/authMiddleware.js';
import { requireAdminPermission } from '../middleware/adminMiddleware.js';
import { calculateVerifiedOrder } from './orderRoutes.js';
import Wallet from '../models/Wallet.js';
import { verifyHmacSignature } from '../services/razorpayPaymentService.js';
import { cashfreeConfig, createCashfreeOrder, confirmCashfree, validCashfreeWebhook } from '../services/cashfree.js';

const router = express.Router();

const protectAdminRoute = (req, res, next) => protect(req, res, () => requireAdminPermission('payments', 'view')(req, res, next));
const protectAdminSettingsRoute = (req, res, next) => protect(req, res, () => requireAdminPermission('settings', 'manage')(req, res, next));

const parseJson = (value, fallback = null) => {
  if (value && typeof value === 'object') return value;
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

// Row 1 belongs to Razorpay. Test activation must not enable live payments.
const gatewaySettingsId = mode => mode === 'production' ? 2 : 3;
const getGatewayStatus = async () => {
  const configuration = cashfreeConfig();
  const [rows] = await query('SELECT enabled FROM payment_gateway_settings WHERE id = ? LIMIT 1', [gatewaySettingsId(configuration.mode)]);
  const enabled = rows[0]?.enabled === true || rows[0]?.enabled === 1 || rows[0]?.enabled === '1';
  return {
    ...configuration,
    enabled: enabled && configuration.configured,
    configured: configuration.configured,
  };
};

const addPaymentEvent = async ({ transactionId = null, eventType, source, details = {}, providerEventId = null }) => {
  try {
    await query(
      `INSERT INTO payment_events
        (id, transactionId, providerEventId, eventType, source, details)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        randomBytes(12).toString('hex'),
        transactionId,
        providerEventId,
        eventType,
        source,
        JSON.stringify(details),
      ]
    );
    return true;
  } catch (error) {
    if (providerEventId && error.code === 'ER_DUP_ENTRY') return false;
    throw error;
  }
};

const findTransaction = async (razorpayOrderId) => {
  const [rows] = await query(
    'SELECT * FROM payment_transactions WHERE razorpayOrderId = ? LIMIT 1',
    [String(razorpayOrderId)]
  );
  if (!rows[0]) return null;
  return { ...rows[0], checkoutData: parseJson(rows[0].checkoutData, {}) };
};

const setFailedPayment = async (transaction, payment, source, providerEventId = null) => {
  const errorCode = String(payment.error_code || payment.error_reason || '').slice(0, 128) || null;
  const errorDescription = String(payment.error_description || payment.error_reason || 'Payment failed').slice(0, 2000);
  await query(
    `UPDATE payment_transactions
     SET status = 'failed', razorpayPaymentId = ?, errorCode = ?, errorDescription = ?
     WHERE id = ? AND status <> 'captured'`,
    [payment.id || null, errorCode, errorDescription, transaction.id]
  );
  await addPaymentEvent({
    transactionId: transaction.id,
    eventType: 'payment.failed',
    source,
    providerEventId,
    details: {
      paymentId: payment.id || null,
      code: errorCode,
      description: errorDescription,
      amount: Number(payment.amount) / 100,
    },
  });
};

const matchesTransaction = (transaction, payment) => (
  payment &&
  payment.order_id === transaction.razorpayOrderId &&
  Number(payment.amount) === Math.round(Number(transaction.amount) * 100) &&
  payment.currency === transaction.currency
);

const recordSuccessfulPayment = async (transaction, payment, source, providerEventId = null) => {
  const paidStatus = payment.status === 'captured' ? 'Paid' : 'Authorized';
  const currentOrder = await Order.findByPaymentAttemptId(transaction.id);
  let order = currentOrder;

  if (!order) {
    const checkout = transaction.checkoutData;
    try {
      order = await Order.create({
        ...checkout,
        orderId: `JIT-${transaction.id.slice(0, 10).toUpperCase()}`,
        totalAmount: Number(transaction.amount),
        paymentMethod: checkout.paymentMethod,
        paymentStatus: paidStatus,
        razorpayOrderId: transaction.razorpayOrderId,
        razorpayPaymentId: payment.id,
        paymentAttemptId: transaction.id,
        status: 'Pending',
      });
    } catch (error) {
      if (error.code !== 'ER_DUP_ENTRY') throw error;
      order = await Order.findByPaymentAttemptId(transaction.id);
      if (!order) throw error;
    }
  }

  if (payment.status === 'captured' && order.paymentStatus !== 'Paid') {
    order = await Order.updatePaymentStatus(transaction.id, 'Paid', payment.id);
  }

  await query(
    `UPDATE payment_transactions
     SET orderId = ?, razorpayPaymentId = ?,
         status = IF(status = 'captured', status, ?),
         errorCode = NULL, errorDescription = NULL
     WHERE id = ?`,
    [
      order.orderId,
      payment.id,
      payment.status === 'captured' ? 'captured' : 'authorized',
      transaction.id,
    ]
  );
  await addPaymentEvent({
    transactionId: transaction.id,
    eventType: payment.status === 'captured' ? 'payment.captured' : 'payment.authorized',
    source,
    providerEventId,
    details: {
      paymentId: payment.id,
      orderId: order.orderId,
      amount: Number(payment.amount) / 100,
      method: payment.method || null,
      status: payment.status,
    },
  });
  return order;
};

const validatePayment = (transaction, payment) => (
  matchesTransaction(transaction, payment) &&
  ['authorized', 'captured'].includes(payment.status)
);

router.get('/config', async (req, res) => {
  try {
    const status = await getGatewayStatus();
    return res.status(200).json({
      success: true,
      enabled: status.enabled,
      provider: 'Cashfree', mode: status.mode,
      currency: 'INR',
    });
  } catch (error) {
    console.error('Unable to read Cashfree configuration:', error.message);
    return res.status(503).json({ success: false, message: 'Payment configuration is temporarily unavailable.' });
  }
});

router.post('/checkout', protect, customerOnly, async (req, res) => {
  try {
    const status = await getGatewayStatus();
    if (!status.enabled) {
      return res.status(503).json({ success: false, message: 'Cashfree is not currently enabled.' });
    }

    const body = req.body || {};
    const billingAddress = readBilling(body.billingAddress);
    if (String(req.user.email || '').trim().toLowerCase() !== String(body.customerEmail || '').trim().toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: 'Use the email address linked to your signed-in customer account.',
      });
    }
    const phoneDigits = String(body.customerPhone || '').replace(/\D/g, '');
    const alternatePhoneDigits = String(body.alternatePhone || '').replace(/\D/g, '');
    if (!String(body.customerName || '').trim() ||
      !String(body.customerEmail || '').trim() ||
      phoneDigits.length < 10 || phoneDigits.length > 15 ||
      (alternatePhoneDigits && (alternatePhoneDigits.length < 10 || alternatePhoneDigits.length > 15)) ||
      !String(body.shippingAddress || '').trim() ||
      !/^\d{6}$/.test(String(body.shippingPincode || '').trim()) ||
      !String(body.shippingArea || '').trim() || String(body.shippingArea).length > 150 ||
      !String(body.shippingState || '').trim() || String(body.shippingState).length > 100 ||
      String(body.nearestLandmark || '').length > 255 ||
      !Array.isArray(body.items) || body.items.length === 0 || body.items.length > 100 ||
      (body.whatsappOptIn !== undefined && typeof body.whatsappOptIn !== 'boolean') ||
      (body.useWallet !== undefined && typeof body.useWallet !== 'boolean') ||
      body.useWallet === true ||
      !Number.isFinite(Number(body.totalAmount)) || Number(body.totalAmount) <= 0 ||
      (body.couponApplied !== undefined && body.couponApplied !== null &&
        (typeof body.couponApplied !== 'string' || body.couponApplied.length > 128))) {
      return res.status(400).json({
        success: false,
        message: body.useWallet
          ? 'Turn off wallet redemption to use Razorpay. Wallet redemption remains available with COD.'
          : 'Please provide valid checkout fields.',
      });
    }

    const verified = await calculateVerifiedOrder({
      items: body.items,
      couponApplied: body.couponApplied,
      submittedTotal: body.totalAmount,
    });
    const cashbackReward = verified.hasProductCashback
      ? 0
      : await Wallet.getCashbackPerDeliveredOrder();
    const totalAmount = Math.round(verified.totalAmount * 100) / 100;
    const transactionId = randomBytes(16).toString('hex');
    const providerOrder = await createCashfreeOrder(transactionId, totalAmount, phoneDigits, req.user.email);
    const checkoutData = {
      customerName: String(body.customerName).trim(),
      customerEmail: String(req.user.email).trim().toLowerCase(),
      customerPhone: String(body.customerPhone).trim(),
      alternatePhone: String(body.alternatePhone || '').trim() || null,
      billingAddress,
      companyName: (String(body.companyName || '').trim() || String(req.user.companyName || '').trim()).slice(0, 255),
      shippingAddress: String(body.shippingAddress).trim(),
      nearestLandmark: String(body.nearestLandmark || '').trim() || null,
      shippingArea: String(body.shippingArea).trim(),
      shippingState: String(body.shippingState).trim(),
      shippingPincode: String(body.shippingPincode).trim(),
      items: verified.items,
      totalAmount,
      processingFee: verified.processingFee,
      gstRate: verified.gstRate,
      cashbackReward,
      paymentMethod: 'Cashfree', gatewayMode: status.mode,
      couponApplied: body.couponApplied ? body.couponApplied.trim().toUpperCase() : null,
      whatsappOptIn: body.whatsappOptIn === true,
    };

    await query(
      `INSERT INTO payment_transactions
        (id, razorpayOrderId, customerName, customerEmail, amount, currency, status, checkoutData)
       VALUES (?, ?, ?, ?, ?, ?, 'created', ?)`,
      [
        transactionId,
        providerOrder.id,
        checkoutData.customerName,
        checkoutData.customerEmail,
        totalAmount,
        'INR',
        JSON.stringify(checkoutData),
      ]
    );
    await addPaymentEvent({
      transactionId,
      eventType: 'checkout.created',
      source: 'checkout',
      details: { amount: totalAmount, currency: 'INR', cashfreeOrderId: providerOrder.id },
    });

    return res.status(201).json({
      success: true,
      payment: {
        transactionId,
        orderId: providerOrder.id,
        paymentSessionId: providerOrder.session,
        mode: status.mode,
      },
    });
  } catch (error) {
    console.error('Unable to create Cashfree checkout:', error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : 'Unable to start Cashfree checkout. Please try again.',
    });
  }
});

router.post('/verify', protect, customerOnly, async (req, res) => {
  const id = req.body?.orderId;
  if (!/^cf_[a-f0-9]{32}$/.test(id)) return res.sendStatus(400);
  try {
    const tx = await findTransaction(id);
    if (!tx || tx.customerEmail.toLowerCase() !== req.user.email.trim().toLowerCase()) return res.sendStatus(404);
    const payment = await confirmCashfree(tx);
    if (!payment) return res.status(409).json({ success: false, message: 'Payment not confirmed. If debited, check My Orders before paying again.' });
    const order = await recordSuccessfulPayment(tx, payment, 'checkout', 'cf:paid:' + payment.id);
    return res.json({ success: true, order });
  } catch (error) {
    console.error('Cashfree verification failed:', error.message);
    return res.status(502).json({ success: false, message: 'Verification delayed. Check My Orders before paying again.' });
  }
});

router.post('/cancel', protect, customerOnly, async (req, res) => {
  const { transactionId } = req.body || {};
  if (typeof transactionId !== 'string' || !transactionId) {
    return res.status(400).json({ success: false, message: 'A payment attempt is required.' });
  }
  try {
    const [rows] = await query(
      `SELECT id FROM payment_transactions
       WHERE id = ? AND customerEmail = ? AND status = 'created' LIMIT 1`,
      [transactionId, String(req.user.email || '').trim().toLowerCase()]
    );
    if (!rows[0]) return res.status(200).json({ success: true });
    await query(
      `UPDATE payment_transactions SET status = 'cancelled'
       WHERE id = ? AND status = 'created'`,
      [transactionId]
    );
    await addPaymentEvent({
      transactionId,
      eventType: 'checkout.dismissed',
      source: 'checkout',
    });
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Unable to record Cashfree checkout dismissal:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to record payment activity.' });
  }
});

router.post('/webhook', async (req, res) => {
  if (req.get('x-webhook-signature')) {
    if (!validCashfreeWebhook(req.rawBody, req.get('x-webhook-timestamp'), req.get('x-webhook-signature'))) {
      return res.sendStatus(401);
    }
    const { type, data } = req.body;
    const id = data?.order?.order_id;
    if (!/^cf_[a-f0-9]{32}$/.test(id)) return res.sendStatus(200);
    try {
      const tx = await findTransaction(id);
      if (!tx || tx.checkoutData.paymentMethod !== 'Cashfree') return res.sendStatus(200);
      if (tx.status === 'captured') return res.sendStatus(200);
      if (type === 'PAYMENT_SUCCESS_WEBHOOK') {
        const payment = await confirmCashfree(tx);
        if (!payment) return res.sendStatus(503);
        await recordSuccessfulPayment(tx, payment, 'webhook', 'cf:paid:' + payment.id);
      } else if (['PAYMENT_FAILED_WEBHOOK', 'PAYMENT_USER_DROPPED_WEBHOOK'].includes(type) && data.payment?.cf_payment_id) {
        await setFailedPayment(tx, {
          id: String(data.payment.cf_payment_id), amount: Math.round(Number(tx.amount) * 100),
          error_description: data.payment.payment_message || type
        }, 'webhook', 'cf:failed:' + data.payment.cf_payment_id);
      }
      return res.sendStatus(200);
    } catch (error) {
      console.error('Cashfree webhook failed:', error.message);
      return res.sendStatus(503);
    }
  }
  // Continue reconciling older orders during migration.
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.get('x-razorpay-signature');
  const providerEventId = req.get('x-razorpay-event-id') || null;
  if (!webhookSecret) {
    return res.status(503).json({ success: false, message: 'Legacy webhook secret is not configured.' });
  }
  if (!Buffer.isBuffer(req.rawBody) ||
    !verifyHmacSignature(req.rawBody.toString('utf8'), signature, webhookSecret)) {
    return res.status(400).json({ success: false, message: 'Invalid legacy webhook signature.' });
  }

  try {
    if (providerEventId) {
      const [existingEvents] = await query(
        'SELECT id FROM payment_events WHERE providerEventId = ? LIMIT 1',
        [providerEventId]
      );
      if (existingEvents[0]) return res.status(200).json({ success: true, duplicate: true });
    }

    const eventType = String(req.body?.event || 'unknown');
    const payment = req.body?.payload?.payment?.entity;
    let transaction = payment?.order_id ? await findTransaction(payment.order_id) : null;
    if (transaction?.checkoutData.paymentMethod === 'Cashfree') return res.sendStatus(400);
    if (transaction && eventType === 'payment.failed') {
      if (matchesTransaction(transaction, payment) && payment.status === 'failed') {
        await setFailedPayment(transaction, payment, 'webhook', providerEventId);
      } else {
        await addPaymentEvent({
          transactionId: transaction.id,
          eventType: 'webhook.rejected',
          source: 'webhook',
          providerEventId,
          details: { reason: 'payment_details_mismatch', providerEventType: eventType },
        });
      }
    } else if (transaction && ['payment.authorized', 'payment.captured'].includes(eventType)) {
      if (validatePayment(transaction, payment)) {
        await recordSuccessfulPayment(transaction, payment, 'webhook', providerEventId);
      } else {
        await addPaymentEvent({
          transactionId: transaction.id,
          eventType: 'webhook.rejected',
          source: 'webhook',
          providerEventId,
          details: { reason: 'payment_details_mismatch', providerEventType: eventType },
        });
      }
    } else {
      await addPaymentEvent({
        transactionId: transaction?.id || null,
        eventType,
        source: 'webhook',
        providerEventId,
        details: payment ? {
          paymentId: payment.id || null,
          orderId: payment.order_id || null,
          status: payment.status || null,
        } : {},
      });
    }
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Unable to process legacy webhook:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to process legacy webhook.' });
  }
});

router.get('/activity', protectAdminRoute, async (req, res) => {
  try {
    const [payments] = await query(
      `SELECT id, razorpayOrderId, razorpayPaymentId, orderId, customerName, customerEmail,
              amount, currency, status, errorCode, errorDescription, createdAt, updatedAt
       FROM payment_transactions
       ORDER BY createdAt DESC LIMIT 100`
    );
    const [events] = await query(
      `SELECT id, transactionId, eventType, source, details, createdAt
       FROM payment_events ORDER BY createdAt DESC LIMIT 200`
    );
    const settings = await getGatewayStatus();
    return res.status(200).json({
      success: true,
      settings: {
        enabled: settings.enabled,
        configured: settings.configured,
        mode: settings.mode,
        provider: 'Cashfree',
      },
      payments: payments.map((payment) => ({
        ...payment,
        provider: payment.razorpayOrderId.startsWith('cf_') ? 'Cashfree' : 'Razorpay',
        amount: Number(payment.amount) || 0,
      })),
      events: events.map((event) => ({ ...event, details: parseJson(event.details, {}) })),
    });
  } catch (error) {
    console.error('Unable to load payment activity:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load payment activity.' });
  }
});

router.put('/settings', protectAdminSettingsRoute, async (req, res) => {
  if (typeof req.body?.enabled !== 'boolean') {
    return res.status(400).json({ success: false, message: 'enabled must be a boolean.' });
  }
  try {
    const configuration = cashfreeConfig();
    if (req.body.enabled && !configuration.configured) {
      return res.status(409).json({
        success: false,
        message: 'Set CASHFREE_APP_ID and CASHFREE_SECRET_KEY on the server before enabling payments.',
      });
    }
    await query(
      `INSERT INTO payment_gateway_settings (id, enabled) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE enabled = VALUES(enabled)`,
      [gatewaySettingsId(configuration.mode), req.body.enabled ? 1 : 0]
    );
    await addPaymentEvent({
      eventType: req.body.enabled ? 'gateway.enabled' : 'gateway.disabled',
      source: 'admin',
      details: { changedBy: req.user?.email || 'admin' },
    });
    const settings = await getGatewayStatus();
    return res.status(200).json({
      success: true,
      settings: {
        enabled: settings.enabled,
        configured: settings.configured,
        mode: settings.mode,
        provider: 'Cashfree',
      },
    });
  } catch (error) {
    console.error('Unable to update Cashfree settings:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to update Cashfree settings.' });
  }
});

export default router;
