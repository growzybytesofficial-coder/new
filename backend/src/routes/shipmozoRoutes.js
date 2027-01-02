import { createHmac, timingSafeEqual } from 'node:crypto';
import { syncNotification } from '../services/shipmentSync.js';
import { receiveShipment } from '../models/Order.js';
import { shipmentEvent, shipmentStage } from '../services/shipmentEvent.js';
import express from 'express';
import { lookupPin } from '../../../shared/pincode.mjs';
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
const coverage = new Map();
// A small reference parcel checks route availability, not the final shipment price.
async function checkCoverage(record, pickup, pin, payment) {
  const key = [pickup, pin, payment].join(':');
  const cached = coverage.get(key);
  if (cached?.until > Date.now()) return cached.value;
  const box = { weight: 500, length: 10, width: 10, height: 5 };
  const value = shipmozoRequest(record.credentials, 'rate-calculator', {
    method: 'POST', body: {
      pickup_pincode: String(pickup), delivery_pincode: pin, payment_type: payment,
      order_amount: 2000, cod_amount: payment === 'COD' ? 2000 : 0,
      ...box, dimensions: [{ ...box, no_of_box: 1 }], shipment_type: 'FORWARD', type_of_package: 'SPS',
    },
  }).then(result => Array.isArray(result.data) ? result.data.length > 0 : null)
    .catch(() => { coverage.delete(key); return null; });
  if (coverage.size >= 2048) coverage.delete(coverage.keys().next().value);
  coverage.set(key, { until: Date.now() + 900000, value });
  return value;
}

router.get('/delivery-pins', protect, async (req, res) => {
  const pins = [...new Set(String(req.query.pins || '').split(','))];
  if (pins.length > 6 || pins.some(pin => !/^\d{6}$/.test(pin) || !lookupPin(pin))) {
    return res.status(400).json({ success: false });
  }
  try {
    const record = await requireConnection();
    const warehouse = (await loadWarehouses(record.credentials)).find(w => String(w.id) === String(record.settings.defaultWarehouseId));
    if (!warehouse?.pincode) return res.status(503).json({ success: false });
    const payment = req.query.payment === 'COD' ? 'COD' : 'PREPAID';
    const results = {};
    for (let i = 0; i < pins.length && !res.destroyed; i += 2) {
      await Promise.all(pins.slice(i, i + 2).map(async pin => {
        results[pin] = await checkCoverage(record, warehouse.pincode, pin, payment);
      }));
    }
    return res.json({ results });
  } catch {
    return res.status(503).json({ success: false });
  }
});
const webhookKey = record => createHmac('sha256', record.credentials.privateKey)
  .update('itsaathi-shipmozo-webhook-v1').digest('hex');

router.post('/webhook/:key', async (req, res) => {
  try {
    const record = await getShipmozoRecord();
    if (!record || !/^[a-f0-9]{64}$/.test(req.params.key) ||
        !timingSafeEqual(Buffer.from(req.params.key), Buffer.from(webhookKey(record)))) return res.sendStatus(403);
    const event = shipmentEvent(req.body);
    if (event.type && event.type.toLowerCase() !== 'forward') return res.json({ success: true, matched: false });
    if ((!event.order && !event.reference && !event.awb) || (!event.status && !event.awb)) return res.sendStatus(400);
    const order = await syncNotification(record.credentials, event);
    return res.json({ success: true, matched: Boolean(order) });
  } catch {
    return res.sendStatus(503);
  }
});

router.use(protect, adminOrManager);

router.get('/webhook-url', requireAdminPermission('app_store', 'manage'), async (_req, res) => {
  try {
    const record = await requireConnection();
    res.set('Cache-Control', 'no-store').json({ path: '/api/shipmozo/webhook/' + webhookKey(record) });
  } catch (error) {
    return respondError(res, error);
  }
});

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
    const availableWarehouses = await loadWarehouses(credentials);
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

async function loadWarehouses(credentials) {
  const payload = await shipmozoRequest(credentials, 'get-warehouses');
  const warehouses = shipmozoData(payload);
  const list = Array.isArray(warehouses) ? warehouses : warehouses?.warehouses;
  if (String(payload.result) !== '1' || !Array.isArray(list)) {
    throw new Error('Shipmozo did not confirm warehouse access. Check both API keys.');
  }
  return list.filter(item => item?.id != null && String(item.status).toUpperCase() === 'ACTIVE');
}

router.get('/warehouses', requireAdminPermission('app_store', 'view'), async (_req, res) => {
  try {
    const record = await requireConnection();
    const warehouses = await loadWarehouses(record.credentials);
    return res.status(200).json({ success: true, warehouses });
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

router.post('/orders/:orderId/rebook', requireAdminPermission('orders', 'manage'), async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (req.body?.confirmedCancelled !== true || !order.shipmozoReferenceId ||
        order.shipmozoReferenceId !== req.body.referenceId ||
        (order.trackingNumber || '') !== req.body.awb || order.shipmozoStatus !== req.body.shipmentStatus ||
        /^(cancelled|returned|delivered|shipped)$/i.test(order.status)) {
      return res.status(409).json({ success: false, message: 'Check the current shipment and order status before rebooking.' });
    }
    const updated = await Order.resetShipmozo(order);
    if (!updated) return res.status(409).json({ success: false, message: 'Shipment changed. Refresh orders first.' });
    return res.json({ success: true, order: updated });
  } catch (error) {
    return respondError(res, error);
  }
});

router.post(['/orders/:orderId/push', '/orders/:orderId/rates', '/orders/:orderId/assign'], requireAdminPermission('orders', 'manage'), async (req, res) => {
  try {
    const record = await requireConnection();
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.shipmozoPackage?.selectedRate || order.shipmozoStatus === 'Courier assignment requested') {
      return res.status(409).json({ success: false, message: 'Courier already selected. Check the shipment in Shipmozo before retrying.' });
    }
    const action = req.path.split('/').filter(Boolean).pop();
    if (action === 'assign' && !order.shipmozoReferenceId) return res.status(409).json({ success: false, message: 'Push this order first.' });
    if (action === 'push' && order.shipmozoReferenceId) return res.status(409).json({ success: false, message: 'This order has already been pushed to Shipmozo' });
    if (order.trackingNumber || /^(cancelled|returned|delivered|shipped)$/i.test(order.status)) {
      return res.status(409).json({ success: false, message: 'Check existing shipment and order status before booking.' });
    }

    const parcel = (order.shipmozoReferenceId ? order.shipmozoPackage : req.body) || {};
    const { city, state } = parcel;
    const rawBoxes = parcel.boxes ?? [parcel];
    if (!String(city || '').trim() || !String(state || '').trim() ||
        !/^\d{6}$/.test(String(order.shippingPincode || '')) || !Array.isArray(rawBoxes) || !rawBoxes.length) {
      return res.status(400).json({ success: false, message: 'Enter city, state, a six-digit delivery PIN and at least one box.' });
    }
    const boxes = rawBoxes.map(box => ({
      weight: Number(box?.weight), length: Number(box?.length), width: Number(box?.width), height: Number(box?.height),
    }));
    const multi = boxes.length > 1;
    for (const [index, box] of boxes.entries()) {
      if (!Number.isSafeInteger(box.weight) || box.weight <= 0 || (!multi && box.weight > 70000) ||
          [box.length, box.width, box.height].some(n => !Number.isFinite(n) || n <= 0 || n > 1000)) {
        return res.status(400).json({ success: false, message: `Box ${index + 1}: enter positive weight (single parcel maximum 70 kg) and dimensions up to 1,000 cm each.` });
      }
    }
    const ewayBill = String(parcel.ewayBill ?? '').replace(/\s/g, '');
    if (action === 'push' && (ewayBill || Number(order.totalAmount) > 50000) && !/^\d{12}$/.test(ewayBill)) {
      return res.status(400).json({ success: false, message: 'Enter the 12-digit GST E-way bill number for this order before pushing to Shipmozo.' });
    }
    const weight = boxes.reduce((sum, box) => sum + box.weight, 0);
    // Shipmozo expects a single package code for both quotes and order creation.
    const packageType = multi ? 'MPS' : 'SPS';
    const dimensions = boxes.map(box => ({ ...box, no_of_box: 1 }));
    const { length, width, height } = boxes[0];
    const warehouseId = String((order.shipmozoReferenceId ? order.shipmozoPackage?.warehouseId : record.settings?.defaultWarehouseId) || '').trim();
    if (!warehouseId) return res.status(400).json({ success: false, message: 'Choose a default pickup warehouse in Integration Apps' });
    const packageInfo = {
      ...(order.shipmozoPackage?.maxCharge ? { maxCharge: order.shipmozoPackage.maxCharge } : {}),
      city: String(city).trim(),
      state: String(state).trim(),
      boxes, weight, ewayBill,
      ...(!multi && { length, width, height }),
      warehouseId,
    };
    const warehouse = (await loadWarehouses(record.credentials)).find(w => String(w.id) === warehouseId);
    if (!warehouse) return res.status(400).json({ success: false, message: 'Choose an active pickup warehouse.' });
    if (action !== 'push') {
      const cod = String(order.paymentMethod).toUpperCase() === 'COD';
      const result = await shipmozoRequest(record.credentials, 'rate-calculator', {
        method: 'POST',
        body: {
          pickup_pincode: String(warehouse.pincode), delivery_pincode: String(order.shippingPincode),
          payment_type: cod ? 'COD' : 'PREPAID', order_amount: Number(order.totalAmount),
          cod_amount: cod ? Number(order.payableAmount ?? order.totalAmount) : 0,
          weight, dimensions, ...(!multi && { length, width, height }),
          shipment_type: 'FORWARD', type_of_package: packageType,
        },
      });
      const rates = (Array.isArray(result.data) ? result.data : []).map(r => ({
        id: r.id, name: r.name, total: Number(r.total_charges), eta: r.estimated_delivery, autoPickup: r.pickups_automatically_scheduled === 'YES',
      })).filter(r => r.id && Number.isFinite(r.total) && r.total > 0).sort((a,b) => a.total - b.total);
      if (action === 'rates') return res.json({ success: true, rates });
      const rate = rates.find(r => String(r.id) === String(req.body?.serviceId));
      if (!rate || rate.total !== Number(req.body?.total) || rate.name !== req.body?.name) {
        return res.status(409).json({ success: false, message: 'Service or price changed. Check live rates again.' });
      }
      if (packageInfo.maxCharge && rate.total > Number(packageInfo.maxCharge)) {
        return res.status(409).json({ success: false, message: 'This rate exceeds the shipping budget.' });
      }
      const assigned = itemData(await shipmozoRequest(record.credentials, 'assign-courier', {
        method: 'POST',
        body: { order_id: order.shipmozoOrderId || order.orderId, courier_id: rate.id },
      }));
      const updatedOrder = await Order.updateShipmozo(order._id, {
        referenceId: assigned.reference_id,
        courier: assigned.courier || assigned.courier_company_service || assigned.courier_company || rate.name,
        trackingNumber: assigned.awb_number || null,
        status: rate.autoPickup ? 'Pickup requested' : assigned.courier || assigned.courier_company_service || assigned.courier_company || assigned.awb_number ? 'Courier assigned' : 'Courier assignment requested',
        package: { ...packageInfo, selectedRate: rate },
      });
      return res.json({ success: true, order: updatedOrder });
    }
    const phone = String(order.customerPhone || '').replace(/\D/g, '').replace(/^(?:0091|91|0)(?=\d{10}$)/, '');
    if (!/^\d{10}$/.test(phone)) {
      return res.status(400).json({ success: false, message: 'Shipmozo requires a 10-digit consignee phone number. Check the order phone number.' });
    }
    const orderDate = new Date(order.createdAt || Date.now()).toISOString().slice(0, 10);
    const bookingId = order.shipmozoPackage?.retryId || order.orderId;
    const payload = await shipmozoRequest(record.credentials, 'push-order', {
      method: 'POST',
      body: {
        order_id: bookingId,
        order_date: orderDate,
        consignee_name: order.customerName,
        consignee_phone: phone,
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
        ...(String(order.paymentMethod || '').toLowerCase() === 'cod' ? { cod_amount: String(order.payableAmount ?? order.totalAmount) } : {}),
        order_amount: Number(order.totalAmount),
        weight,
        type_of_package: packageType,
        ...(multi ? { dimensions } : { length, width, height }),
        ...(ewayBill && { gst_ewaybill_number: ewayBill }),
        warehouse_id: warehouseId,
        shipment_type: 'FORWARD',
      },
    });
    const result = itemData(payload);
    const referenceId = result.reference_id || result.order_id;
    if (!referenceId) throw new Error('Missing Shipmozo reference. Check the seller panel before retrying.');
    const updatedOrder = await Order.updateShipmozo(order._id, {
      orderId: String(result.order_id || bookingId),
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
    if (order.shipmozoPackage?.selectedRate || order.shipmozoStatus === 'Courier assignment requested') {
      return res.status(409).json({ success: false, message: 'Courier already selected. Check the shipment in Shipmozo before retrying.' });
    }
    if (order.trackingNumber) return res.status(409).json({ success: false, message: 'Courier already assigned' });
    if (order.shipmozoPackage?.maxCharge) {
      return res.status(409).json({ success: false, message: 'Auto-assignment cannot guarantee the price limit. Select a courier within budget in Shipmozo.' });
    }
    const result = itemData(await shipmozoRequest(record.credentials, 'auto-assign-order', {
      method: 'POST', body: { order_id: order.shipmozoOrderId || order.orderId },
    }));
    const updatedOrder = await Order.updateShipmozo(order._id, {
      referenceId: result.reference_id,
      courier: result.courier_company || result.courier_company_service || null,
      trackingNumber: result.awb_number || null,
      status: result.awb_number ? 'Courier assigned' : 'Courier assignment requested',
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
    const manualPickup = order.shipmozoStatus === 'Courier assigned' && order.shipmozoPackage?.selectedRate;
    if ((!order.trackingNumber && !manualPickup) || order.shipmozoPackage?.selectedRate?.autoPickup ||
        /^(cancelled|returned|delivered|shipped)$/i.test(order.status) || /^Pickup (scheduled|requested)$/i.test(order.shipmozoStatus)) {
      return res.status(409).json({ success: false, message: 'Check courier assignment and existing pickup first.' });
    }
    const result = itemData(await shipmozoRequest(record.credentials, 'schedule-pickup', {
      method: 'POST', body: { order_id: order.shipmozoOrderId || order.orderId },
    }));
    const updatedOrder = await Order.updateShipmozo(order._id, {
      courier: result.courier || null,
      trackingNumber: result.awb_number || null,
      status: result.awb_number ? 'Pickup scheduled' : 'Pickup requested',
    });
    return res.status(200).json({ success: true, order: updatedOrder, shipmozo: result });
  } catch (error) {
    return respondError(res, error);
  }
});

router.post(['/orders/:orderId/track', '/orders/:orderId/link'], requireAdminPermission('orders', 'manage'), async (req, res) => {
  try {
    const record = await requireConnection();
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    const linking = req.path.endsWith('/link');
    const awb = linking ? String(req.body?.awb || '').trim() : order.trackingNumber;
    if (!awb || !/^[a-zA-Z0-9_-]{4,64}$/.test(awb)) return res.status(400).json({ success: false, message: 'Enter a valid AWB.' });
    const result = itemData(await shipmozoRequest(record.credentials, 'track-order', {
      queryParams: { awb_number: awb },
    }));
    const event = shipmentEvent(result);
    if (event.awb !== awb || !event.status || (linking && (!event.order || event.order !== req.body?.remoteId?.trim() ||
        result.is_rto === 'YES' || /cancel/i.test(event.status)))) {
      return res.status(409).json({ success: false, message: 'Check the Shipmozo order ID, AWB and shipment status.' });
    }
    const updatedOrder = await receiveShipment(event, shipmentStage(event.status),
      linking ? { linkId: order._id } : { trackingId: order._id });
    if (!updatedOrder) return res.status(409).json({ success: false, message: 'Shipment conflict, older update or closed order. Refresh and verify the AWB.' });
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
