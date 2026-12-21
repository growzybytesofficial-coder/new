import express from 'express';
import Order, { markWhatsappSent } from '../models/Order.js';
import { protect } from '../middleware/authMiddleware.js';
import { adminOrManager, requireAdminPermission, requireAnyAdminPermission } from '../middleware/adminMiddleware.js';
import { deleteIntegrationRecord, getIntegrationRecord, saveIntegrationRecord } from '../services/integrationCredentialStore.js';
import { sendAiSensyTemplate } from '../services/aisensyService.js';

const PROVIDER = 'aisensy';
const router = express.Router();
router.use(protect, adminOrManager);

const respondError = (res, error) => res.status(error.statusCode || 502).json({
  success: false,
  message: error.message || 'AiSensy request failed',
  ...(error.aisTraceId ? { aisTraceId: error.aisTraceId } : {}),
});

router.get('/config', requireAnyAdminPermission(['app_store', 'orders'], 'view'), async (_req, res) => {
  try {
    const record = await getIntegrationRecord(PROVIDER);
    return res.status(200).json({
      success: true,
      connected: Boolean(record?.credentials?.apiKey),
      campaignName: record?.settings?.campaignName || '',
      keyConfigured: Boolean(record?.credentials?.apiKey),
    });
  } catch (error) {
    return respondError(res, error);
  }
});

router.post('/config', requireAdminPermission('app_store', 'manage'), async (req, res) => {
  try {
    const current = await getIntegrationRecord(PROVIDER);
    const apiKey = String(req.body?.apiKey || current?.credentials?.apiKey || '').trim();
    const campaignName = String(req.body?.campaignName || '').trim();
    if (!apiKey) return res.status(400).json({ success: false, message: 'AiSensy API Campaign key is required' });
    if (!campaignName || campaignName.length > 128 || campaignName.includes('/')) {
      return res.status(400).json({ success: false, message: 'Enter the exact live API campaign name from AiSensy (without /)' });
    }
    await saveIntegrationRecord(PROVIDER, { apiKey }, { campaignName });
    return res.status(200).json({ success: true, connected: true, campaignName });
  } catch (error) {
    return respondError(res, error);
  }
});

router.delete('/config', requireAdminPermission('app_store', 'manage'), async (_req, res) => {
  try {
    await deleteIntegrationRecord(PROVIDER);
    return res.status(200).json({ success: true, connected: false });
  } catch (error) {
    return respondError(res, error);
  }
});

router.post('/orders/:orderId/send', requireAdminPermission('orders', 'manage'), async (req, res) => {
  try {
    const record = await getIntegrationRecord(PROVIDER);
    if (!record?.credentials?.apiKey) {
      return res.status(400).json({ success: false, message: 'Configure AiSensy in Admin Panel → Integration Apps first' });
    }
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (!order.whatsappOptIn) {
      return res.status(403).json({ success: false, message: 'This customer did not opt in to WhatsApp order updates at checkout' });
    }

    const templateParams = req.body?.templateParams ?? [];
    if (!Array.isArray(templateParams) || templateParams.length > 20 || templateParams.some((value) => typeof value !== 'string')) {
      return res.status(400).json({ success: false, message: 'Template parameters must be an array of up to 20 strings' });
    }
    const campaignName = String(req.body?.campaignName || record.settings?.campaignName || '').trim();
    if (!campaignName || campaignName.includes('/')) {
      return res.status(400).json({ success: false, message: 'Configure the exact live AiSensy campaign name first' });
    }
    let phone = String(order.customerPhone || '').replace(/\D/g, '');
    if (phone.startsWith('0')) phone = phone.slice(1);
    if (phone.length === 10) phone = `91${phone}`;
    if (phone.length < 11 || phone.length > 15) {
      return res.status(400).json({ success: false, message: 'Customer phone number must include a valid country code' });
    }

    const result = await sendAiSensyTemplate({
      apiKey: record.credentials.apiKey,
      campaignName,
      destination: `+${phone}`,
      userName: String(order.customerName || 'Customer').slice(0, 256),
      templateParams,
    });
    const updatedOrder = await markWhatsappSent(order._id, result.submitted_message_id || null);
    return res.status(200).json({
      success: true,
      queued: true,
      submittedMessageId: result.submitted_message_id || null,
      order: updatedOrder,
      message: 'AiSensy accepted the message request. This confirms it was queued, not delivered.',
    });
  } catch (error) {
    return respondError(res, error);
  }
});

export default router;
