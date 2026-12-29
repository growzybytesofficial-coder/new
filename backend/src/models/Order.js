import { checkCoupon, orderTotalWithFee } from '../../../shared/orderPolicy.mjs';
import { randomBytes } from 'crypto';
import { getPool, query } from '../config/db.js';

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

const parseJson = (value, fallback = null) => {
  if (value && typeof value === 'object') return value;
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const mapOrder = (row, includePrivateNote = true) => {
  const order = {
    ...row,
    billingAddress: parseJson(row.billingAddress),
    _id: row.id,
    items: parseItems(row.items),
    totalAmount: Number(row.totalAmount),
    processingFee: Number(row.processingFee) || 0,
    gstRate: row.gstRate == null ? null : Number(row.gstRate),
    payableAmount: row.payableAmount == null ? Number(row.totalAmount) : Number(row.payableAmount),
    walletUsed: Number(row.walletUsed) || 0,
    cashbackReward: Number(row.cashbackReward) || 0,
    shipmozoPackage: parseJson(row.shipmozoPackage),
    whatsappOptIn: row.whatsappOptIn === true || row.whatsappOptIn === 1 || row.whatsappOptIn === '1',
  };
  if (!includePrivateNote) delete order.privateNote;
  return order;
};

export const find = async ({ customerEmail } = {}) => {
  const [rows] = await query(
    `SELECT o.*, b.billName, b.mediaType AS billType, b.updatedAt AS billUpdatedAt
     FROM orders o LEFT JOIN order_bills b ON b.orderKey = o.id AND b.ownerEmail = LOWER(TRIM(o.customerEmail))
     ${customerEmail ? 'WHERE LOWER(TRIM(o.customerEmail)) = ?' : ''}
     ORDER BY o.createdAt DESC`,
    customerEmail ? [String(customerEmail).trim().toLowerCase()] : []
  );
  return rows.map((row) => mapOrder(row, !customerEmail));
};

export const findById = async (id) => {
  const [rows] = await query(
    'SELECT * FROM orders WHERE id = ? OR orderId = ? LIMIT 1',
    [String(id), String(id)]
  );
  return rows[0] ? mapOrder(rows[0]) : null;
};

export const findByPaymentAttemptId = async (paymentAttemptId) => {
  const [rows] = await query(
    'SELECT * FROM orders WHERE paymentAttemptId = ? LIMIT 1',
    [String(paymentAttemptId)]
  );
  return rows[0] ? mapOrder(rows[0]) : null;
};

export const create = async (data) => {
  const id = randomBytes(12).toString('hex');
  const connection = await getPool().getConnection();
  let walletUsed = 0;
  let payableAmount = Number(data.totalAmount);
  let paymentMethod = data.paymentMethod || 'COD';

  try {
    await connection.beginTransaction();
    if (data.paymentAttemptId) {
      const [existingOrders] = await connection.execute(
        'SELECT * FROM orders WHERE paymentAttemptId = ? LIMIT 1',
        [String(data.paymentAttemptId)]
      );
      if (existingOrders[0]) {
        await connection.commit();
        return mapOrder(existingOrders[0]);
      }
    }

    if (data.couponApplied) {
      const [rows] = await connection.execute('SELECT state FROM admin_state WHERE id = 1 FOR UPDATE');
      const raw = rows[0]?.state;
      const state = typeof raw === 'string' ? JSON.parse(raw) : raw;
      const coupon = state?.coupons?.find(c => String(c.code).trim().toUpperCase() === data.couponApplied);
      // Already paid Razorpay orders must retain their originally verified discount.
      if (!data.paymentAttemptId) {
        const subtotal = data.items.reduce((sum, item) => sum + Math.round(item.lineTotal * 100), 0) / 100;
        const result = checkCoupon(coupon, subtotal);
        if (!result.valid || Math.abs(orderTotalWithFee(subtotal - result.discount, data.processingFee ?? 0) - data.totalAmount) > 0.02) {
          throw Object.assign(new Error(result.message || 'Coupon changed. Please reapply it.'), { statusCode: 409 });
        }
      }
      if (coupon) {
        coupon.usageCount = Number(coupon.usageCount || 0) + 1;
        await connection.execute('UPDATE admin_state SET state = ? WHERE id = 1', [JSON.stringify(state)]);
      }
    }

    if (data.walletUserId) {
      const [users] = await connection.execute(
        'SELECT email, cashbackBalance FROM users WHERE id = ? LIMIT 1 FOR UPDATE',
        [String(data.walletUserId)]
      );
      if (!users[0] || String(users[0].email).trim().toLowerCase() !==
        String(data.customerEmail).trim().toLowerCase()) {
        const error = new Error('Sign in with the same customer account email to use wallet balance.');
        error.statusCode = 403;
        throw error;
      }

      const availableBalance = Math.max(0, Number(users[0].cashbackBalance) || 0);
      walletUsed = Math.min(availableBalance, payableAmount);
      payableAmount = Math.max(0, payableAmount - walletUsed);
    }

    await connection.execute(
      `INSERT INTO orders
        (id, orderId, customerName, customerEmail, customerPhone, alternatePhone, shippingAddress, billingAddress,
         nearestLandmark, shippingArea, shippingState, shippingPincode,
         items, totalAmount, processingFee, gstRate, payableAmount, walletUsed, cashbackReward, status, paymentMethod,
         couponApplied, trackingNumber, privateNote, whatsappOptIn, paymentStatus,
         razorpayOrderId, razorpayPaymentId, paymentAttemptId)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.orderId,
        data.customerName,
        data.customerEmail,
        data.customerPhone,
        data.alternatePhone || null,
        data.shippingAddress,
        data.billingAddress ? JSON.stringify(data.billingAddress) : null,
        data.nearestLandmark || null,
        data.shippingArea || null,
        data.shippingState || null,
        data.shippingPincode,
        JSON.stringify(data.items),
        Number(data.totalAmount),
        data.processingFee ?? 0,
        data.gstRate == null ? null : Number(data.gstRate),
        payableAmount,
        walletUsed,
        Number(data.cashbackReward) || 0,
        data.status || 'Pending',
        payableAmount === 0 && walletUsed > 0 ? 'Wallet' : paymentMethod,
        data.couponApplied || null,
        data.trackingNumber || null,
        data.privateNote || null,
        data.whatsappOptIn ? 1 : 0,
        data.paymentStatus || (payableAmount === 0 && walletUsed > 0 ? 'Paid' : 'Unpaid'),
        data.razorpayOrderId || null,
        data.razorpayPaymentId || null,
        data.paymentAttemptId || null,
      ]
    );

    if (walletUsed > 0 && data.walletUserId) {
      await connection.execute(
        `UPDATE users
         SET cashbackBalance = cashbackBalance - ?, usedCashback = usedCashback + ?
         WHERE id = ?`,
        [walletUsed, walletUsed, String(data.walletUserId)]
      );
      await connection.execute(
        `INSERT INTO wallet_transactions
          (id, userId, orderId, type, amount, description)
         VALUES (?, ?, ?, 'debit', ?, ?)`,
        [
          randomBytes(12).toString('hex'),
          String(data.walletUserId),
          data.orderId,
          walletUsed,
          `Wallet used for order ${data.orderId}`,
        ]
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return findById(id);
};

export const updateDetails = async (id, details) => {
  await query(
    `UPDATE orders SET trackingNumber = ?, privateNote = ?
     WHERE id = ? OR orderId = ?`,
    [details.trackingNumber ?? null, details.privateNote ?? null, String(id), String(id)]
  );
  return findById(id);
};

export const updateShipmozo = async (id, details) => {
  await query(
    `UPDATE orders SET
      shipmozoOrderId = COALESCE(?, shipmozoOrderId),
      shipmozoReferenceId = COALESCE(?, shipmozoReferenceId),
      shipmozoCourier = COALESCE(?, shipmozoCourier),
      shipmozoStatus = COALESCE(?, shipmozoStatus),
      status = COALESCE(?, status),
      trackingNumber = COALESCE(?, trackingNumber),
      shipmozoPackage = COALESCE(?, shipmozoPackage)
     WHERE id = ? OR orderId = ?`,
    [
      details.orderId ?? null,
      details.referenceId ?? null,
      details.courier ?? null,
      details.status ?? null,
      details.orderStatus ?? null,
      details.trackingNumber ?? null,
      details.package ? JSON.stringify(details.package) : null,
      String(id),
      String(id),
    ]
  );
  return findById(id);
};

export const markWhatsappSent = async (id, messageId) => {
  await query(
    'UPDATE orders SET whatsappLastMessageId = ?, whatsappLastSentAt = CURRENT_TIMESTAMP WHERE id = ? OR orderId = ?',
    [messageId || null, String(id), String(id)]
  );
  return findById(id);
};

export const upsertMany = async (orders) => {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const savedOrders = [];
    for (const order of orders) {
      await connection.execute(
        `INSERT INTO orders
          (id, orderId, customerName, customerEmail, customerPhone, alternatePhone, shippingAddress,
           nearestLandmark, shippingArea, shippingState, shippingPincode,
           items, totalAmount, processingFee, status, paymentMethod, couponApplied, trackingNumber, privateNote, whatsappOptIn)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           customerName = VALUES(customerName),
           customerEmail = VALUES(customerEmail),
           customerPhone = VALUES(customerPhone),
           alternatePhone = VALUES(alternatePhone),
           shippingAddress = VALUES(shippingAddress),
           nearestLandmark = VALUES(nearestLandmark),
           shippingArea = VALUES(shippingArea),
           shippingState = VALUES(shippingState),
           shippingPincode = VALUES(shippingPincode),
           items = VALUES(items),
           totalAmount = VALUES(totalAmount),
           processingFee = VALUES(processingFee),
           status = VALUES(status),
           paymentMethod = VALUES(paymentMethod),
           couponApplied = VALUES(couponApplied),
           trackingNumber = VALUES(trackingNumber),
           privateNote = VALUES(privateNote),
           whatsappOptIn = VALUES(whatsappOptIn)`,
        [
          randomBytes(12).toString('hex'),
          order.orderId,
          order.customerName,
          order.customerEmail,
          order.customerPhone,
          order.alternatePhone || null,
          order.shippingAddress,
          order.nearestLandmark || null,
          order.shippingArea || null,
          order.shippingState || null,
          order.shippingPincode || '',
          JSON.stringify(order.items),
          Number(order.totalAmount),
          order.processingFee ?? 0,
          order.status || 'Pending',
          order.paymentMethod || 'COD',
          order.couponApplied || null,
          order.trackingNumber || null,
          order.privateNote || null,
          order.whatsappOptIn ? 1 : 0,
        ]
      );
      const [rows] = await connection.execute(
        'SELECT * FROM orders WHERE orderId = ? LIMIT 1',
        [order.orderId]
      );
      savedOrders.push(mapOrder(rows[0]));
    }
    await connection.commit();
    return savedOrders;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const updateStatus = async (id, status) => {
  await query(
    'UPDATE orders SET status = ? WHERE id = ? OR orderId = ?',
    [status, String(id), String(id)]
  );
  return findById(id);
};

export const updatePaymentStatus = async (paymentAttemptId, paymentStatus, razorpayPaymentId) => {
  await query(
    `UPDATE orders
     SET paymentStatus = ?, razorpayPaymentId = COALESCE(?, razorpayPaymentId)
     WHERE paymentAttemptId = ?`,
    [paymentStatus, razorpayPaymentId || null, String(paymentAttemptId)]
  );
  return findByPaymentAttemptId(paymentAttemptId);
};

export const deleteById = async (id) => {
  const [result] = await query(
    'DELETE FROM orders WHERE id = ? OR orderId = ?',
    [String(id), String(id)]
  );
  return result.affectedRows > 0;
};

export default {
  find,
  findById,
  findByPaymentAttemptId,
  create,
  updateStatus,
  updatePaymentStatus,
  updateDetails,
  updateShipmozo,
  markWhatsappSent,
  upsertMany,
  deleteById,
};
