import express from 'express';
import Order from '../models/Order.js';
import Wallet from '../models/Wallet.js';
import { protect } from '../middleware/authMiddleware.js';
import { adminOrManager, requireAdminPermission, requireAnyAdminPermission } from '../middleware/adminMiddleware.js';
import {
  disconnectShipmozo,
  getShipmozoRecord,
  saveShipmozoConnection,
  shipmozoData,
  shipmozoRequest,
  updateShipmozoSettings,
} from '../services/shipmozoService.js';

const router = express.Router();
router.use(protect, adminOrManager);

const respondError = (res, error) => res.status(error.statusCode || 502).json({
  success: false,
  message: error.message || 'Shipmozo request failed',
});

const requireConnection = async () => {
  const record = await getShipmozoRecord();
  if (!record) {
    const error = new Error('Connect Shipmozo in Integration Apps first');
    error.statusCode = 400;
    throw error;
  }
  return record;
};

const itemData = (payload) => {
  const data = shipmozoData(payload);
  return Array.isArray(data) ? data[0] || {} : data || {};
};

const storeOrderStatusFromTracking = (status) => {
  const value = String(status || '').toLowerCase();
  if (value.includes('deliver')) return 'Delivered';
  if (value.includes('cancel')) return 'Cancelled';
  if (value.includes('return') || value.includes('rto')) return 'Returned';
  if (['shipped', 'picked', 'dispatch', 'transit', 'manifest', 'out for delivery'].some((word) => value.includes(word))) return 'Shipped';
  return null;
};

router.get('/status', requireAnyAdminPermission(['app_store', 'orders'], 'view'), async (_req, res) => {
  try {
    const record = await getShipmozoRecord();
    return res.status(200).json({
      success: true,
      connected: Boolean(record),
      defaultWarehouseId: record?.settings?.defaultWarehouseId || '',
    });
  } catch (error) {
    return respondError(res, error);
  }
});

router.post('/connect', requireAdminPermission('app_store', 'manage'), async (req, res) => {
  try {
    const publicKey = String(req.body?.publicKey || '').trim();
    const privateKey = String(req.body?.privateKey || '').trim();
    if (!publicKey || !privateKey) {
      return res.status(400).json({ success: false, message: 'Public key and private key are required' });
    }

    const credentials = { publicKey, privateKey };
    await shipmozoRequest(credentials, 'info');
    const warehouses = shipmozoData(await shipmozoRequest(credentials, 'get-warehouses'));
    const availableWarehouses = Array.isArray(warehouses) ? warehouses : warehouses?.warehouses || [];
    const selectedWarehouse = String(req.body?.defaultWarehouseId ||
      availableWarehouses.find((warehouse) => String(warehouse.default).toLowerCase() === 'yes')?.id ||
      availableWarehouses[0]?.id || '');

    await saveShipmozoConnection(credentials, { defaultWarehouseId: selectedWarehouse });
    return res.status(200).json({
      success: true,
      connected: true,
      defaultWarehouseId: selectedWarehouse,
      warehouses: availableWarehouses,
    });
  } catch (error) {
    return respondError(res, error);
  }
});

router.get('/warehouses', requireAdminPermission('app_store', 'view'), async (_req, res) => {
  try {
    const record = await requireConnection();
    const payload = await shipmozoRequest(record.credentials, 'get-warehouses');
    const warehouses = shipmozoData(payload);
    return res.status(200).json({ success: true, warehouses: Array.isArray(warehouses) ? warehouses : warehouses?.warehouses || [] });
  } catch (error) {
    return respondError(res, error);
  }
});

router.put('/settings', requireAdminPermission('app_store', 'manage'), async (req, res) => {
  try {
    const record = await requireConnection();
    const defaultWarehouseId = String(req.body?.defaultWarehouseId || '').trim();
    if (!defaultWarehouseId) return res.status(400).json({ success: false, message: 'Choose a pickup warehouse' });
    await updateShipmozoSettings({ ...record.settings, defaultWarehouseId });
    return res.status(200).json({ success: true, defaultWarehouseId });
  } catch (error) {
    return respondError(res, error);
  }
});

router.delete('/connection', requireAdminPermission('app_store', 'manage'), async (_req, res) => {
  try {
    await disconnectShipmozo();
    return res.status(200).json({ success: true, connected: false });
  } catch (error) {
    return respondError(res, error);
  }
});

router.post('/orders/:orderId/push', requireAdminPermission('orders', 'manage'), async (req, res) => {
  try {
    const record = await requireConnection();
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.shipmozoReferenceId) return res.status(409).json({ success: false, message: 'This order has already been pushed to Shipmozo' });

    const { city, state, weight, length, width, height } = req.body || {};
    const numbers = [weight, length, width, height].map(Number);
    if (!String(city || '').trim() || !String(state || '').trim() ||
      !/^\d{6}$/.test(String(order.shippingPincode || '')) ||
      numbers.some((value) => !Number.isFinite(value) || value <= 0)) {
      return res.status(400).json({
        success: false,
        message: 'Enter consignee city and state plus positive package weight (grams) and dimensions (cm). A valid 6-digit delivery pincode is also required.',
      });
    }

    const warehouseId = String(record.settings?.defaultWarehouseId || '').trim();
    if (!warehouseId) return res.status(400).json({ success: false, message: 'Choose a default pickup warehouse in Integration Apps' });
    const packageInfo = {
      city: String(city).trim(),
      state: String(state).trim(),
      weight: numbers[0],
      length: numbers[1],
      width: numbers[2],
      height: numbers[3],
      warehouseId,
    };
    const orderDate = new Date(order.createdAt || Date.now()).toISOString().slice(0, 10);
    const payload = await shipmozoRequest(record.credentials, 'push-order', {
      method: 'POST',
      body: {
        order_id: order.orderId,
        order_date: orderDate,
        consignee_name: order.customerName,
        consignee_phone: String(order.customerPhone || '').replace(/\D/g, ''),
        consignee_email: order.customerEmail,
        consignee_address_line_one: [
          order.shippingAddress,
          order.nearestLandmark && `Landmark: ${order.nearestLandmark}`,
          order.shippingArea,
        ].filter(Boolean).join(', '),
        consignee_pin_code: order.shippingPincode,
        consignee_city: packageInfo.city,
        consignee_state: packageInfo.state,
        product_detail: (order.items || []).map((item) => ({
          name: String(item.name || item.description || 'Product'),
          sku_number: String(item.sku || item.productSlug || order.orderId),
          quantity: Number(item.qty || item.quantity || 1),
          unit_price: Number(item.price || item.unit_price || 0),
        })),
        payment_type: String(order.paymentMethod || '').toLowerCase() === 'cod' ? 'COD' : 'PREPAID',
        ...(String(order.paymentMethod || '').toLowerCase() === 'cod' ? { cod_amount: String(order.totalAmount) } : {}),
        order_amount: Number(order.totalAmount),
        weight: packageInfo.weight,
        length: packageInfo.length,
        width: packageInfo.width,
        height: packageInfo.height,
        warehouse_id: warehouseId,
        type_of_package: 'SPS',
        shipment_type: 'FORWARD',
      },
    });
    const result = itemData(payload);
    const referenceId = result.reference_id || result.order_id;
    const updatedOrder = await Order.updateShipmozo(order._id, {
      orderId: String(result.order_id || order.orderId),
      referenceId: String(referenceId || ''),
      status: 'Order pushed',
      package: packageInfo,
    });
    return res.status(200).json({ success: true, order: updatedOrder, shipmozo: result });
  } catch (error) {
    return respondError(res, error);
  }
});

router.post('/orders/:orderId/auto-assign', requireAdminPermission('orders', 'manage'), async (req, res) => {
  try {
    const record = await requireConnection();
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (!order.shipmozoReferenceId) return res.status(400).json({ success: false, message: 'Push this order to Shipmozo first' });
    const result = itemData(await shipmozoRequest(record.credentials, 'auto-assign-order', {
      method: 'POST', body: { order_id: order.shipmozoOrderId || order.orderId },
    }));
    const updatedOrder = await Order.updateShipmozo(order._id, {
      referenceId: result.reference_id,
      courier: result.courier_company || result.courier_company_service || null,
      trackingNumber: result.awb_number || null,
      status: result.awb_number ? 'Courier assigned' : 'Courier assignment requested',
      orderStatus: result.awb_number ? 'Shipped' : null,
    });
    return res.status(200).json({ success: true, order: updatedOrder, shipmozo: result });
  } catch (error) {
    return respondError(res, error);
  }
});

router.post('/orders/:orderId/schedule-pickup', requireAdminPermission('orders', 'manage'), async (req, res) => {
  try {
    const record = await requireConnection();
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (!order.shipmozoReferenceId) return res.status(400).json({ success: false, message: 'Push this order to Shipmozo first' });
    const result = itemData(await shipmozoRequest(record.credentials, 'schedule-pickup', {
      method: 'POST', body: { order_id: order.shipmozoOrderId || order.orderId },
    }));
    const updatedOrder = await Order.updateShipmozo(order._id, {
      courier: result.courier || null,
      trackingNumber: result.awb_number || null,
      status: result.awb_number ? 'Pickup scheduled' : 'Pickup requested',
      orderStatus: result.awb_number ? 'Shipped' : null,
    });
    return res.status(200).json({ success: true, order: updatedOrder, shipmozo: result });
  } catch (error) {
    return respondError(res, error);
  }
});

router.post('/orders/:orderId/track', requireAdminPermission('orders', 'manage'), async (req, res) => {
  try {
    const record = await requireConnection();
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (!order.trackingNumber) return res.status(400).json({ success: false, message: 'This shipment does not have an AWB yet' });
    const result = itemData(await shipmozoRequest(record.credentials, 'track-order', {
      queryParams: { awb_number: order.trackingNumber },
    }));
    const updatedOrder = await Order.updateShipmozo(order._id, {
      courier: result.courier || null,
      status: result.current_status || order.shipmozoStatus,
      orderStatus: storeOrderStatusFromTracking(result.current_status),
    });
    if (updatedOrder?.status === 'Delivered') {
      await Wallet.creditDeliveredOrder({
        orderId: updatedOrder.orderId,
        customerEmail: updatedOrder.customerEmail,
        amount: updatedOrder.cashbackReward,
      });
    }
    return res.status(200).json({ success: true, order: updatedOrder, tracking: result });
  } catch (error) {
    return respondError(res, error);
  }
});

router.get('/orders/:orderId/label', requireAdminPermission('orders', 'manage'), async (req, res) => {
  try {
    const record = await requireConnection();
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (!order.trackingNumber) return res.status(400).json({ success: false, message: 'This shipment does not have an AWB yet' });
    const result = itemData(await shipmozoRequest(record.credentials, `get-order-label/${encodeURIComponent(order.trackingNumber)}`));
    return res.status(200).json({ success: true, label: result.label || result.label_data || null });
  } catch (error) {
    return respondError(res, error);
  }
});

export default router;
