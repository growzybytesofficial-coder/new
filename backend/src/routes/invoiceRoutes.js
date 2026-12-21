import express from 'express';
import Invoice from '../models/Invoice.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireAdminPermission } from '../middleware/adminMiddleware.js';

const router = express.Router();
const viewInvoices = [protect, requireAdminPermission('invoices', 'view')];
const manageInvoices = [protect, requireAdminPermission('invoices', 'manage')];

const invoicePayload = (body) => (
  body && body.invoice && typeof body.invoice === 'object' && !Array.isArray(body.invoice)
    ? body.invoice
    : body
);

const validInvoiceNumber = (value) => (
  typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 128
);
const validStatus = (value) => value === undefined || ['draft', 'saved'].includes(value);

const validateInvoice = (invoice, index = null) => {
  const prefix = index === null ? '' : `invoices[${index}]: `;
  if (!invoice || typeof invoice !== 'object' || Array.isArray(invoice) ||
    !validInvoiceNumber(invoice.invoiceNumber)) {
    return `${prefix}a valid invoiceNumber is required`;
  }
  if (!validStatus(invoice.status)) return `${prefix}status must be draft or saved`;
  return null;
};

router.get('/', ...viewInvoices, async (req, res) => {
  try {
    const invoices = await Invoice.findAll();
    return res.status(200).json({ success: true, invoices });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve saved invoices',
      error: error.message,
    });
  }
});

router.post('/', ...manageInvoices, async (req, res) => {
  const invoice = invoicePayload(req.body);
  const validationError = validateInvoice(invoice);
  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError,
    });
  }
  try {
    const savedInvoice = await Invoice.upsert({
      ...invoice,
      invoiceNumber: invoice.invoiceNumber.trim(),
      status: invoice.status || 'saved',
    });
    return res.status(200).json({ success: true, invoice: savedInvoice });
  } catch (error) {
    return res.status(error.code === 'ER_DUP_ENTRY' ? 409 : 500).json({
      success: false,
      message: 'Failed to save invoice',
      error: error.message,
    });
  }
});

router.post('/import', ...manageInvoices, async (req, res) => {
  const input = req.body?.invoices;
  if (!Array.isArray(input) || input.length === 0 || input.length > 500) {
    return res.status(400).json({
      success: false,
      message: 'invoices must be a non-empty array of at most 500 records',
    });
  }
  for (let index = 0; index < input.length; index += 1) {
    const validationError = validateInvoice(input[index], index);
    if (validationError) return res.status(400).json({ success: false, message: validationError });
  }
  try {
    const invoices = await Invoice.upsertMany(input.map((invoice) => ({
      ...invoice,
      invoiceNumber: invoice.invoiceNumber.trim(),
      status: invoice.status || 'saved',
    })));
    return res.status(200).json({ success: true, count: invoices.length, invoices });
  } catch (error) {
    return res.status(error.code === 'ER_DUP_ENTRY' ? 409 : 500).json({
      success: false,
      message: 'Failed to import invoices',
      error: error.message,
    });
  }
});

router.put('/:id', ...manageInvoices, async (req, res) => {
  const invoice = invoicePayload(req.body);
  if (!invoice || typeof invoice !== 'object' || Array.isArray(invoice)) {
    return res.status(400).json({ success: false, message: 'Invoice data must be an object' });
  }
  try {
    const existing = await Invoice.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Saved invoice not found' });
    const updatedData = {
      ...existing,
      ...invoice,
      invoiceNumber: invoice.invoiceNumber === undefined ? existing.invoiceNumber : invoice.invoiceNumber,
      status: invoice.status === undefined ? existing.status : invoice.status,
    };
    const validationError = validateInvoice(updatedData);
    if (validationError) return res.status(400).json({ success: false, message: validationError });
    updatedData.invoiceNumber = updatedData.invoiceNumber.trim();
    const updatedInvoice = await Invoice.updateById(req.params.id, updatedData);
    return res.status(200).json({ success: true, invoice: updatedInvoice });
  } catch (error) {
    return res.status(error.code === 'ER_DUP_ENTRY' ? 409 : 500).json({
      success: false,
      message: 'Failed to update invoice',
      error: error.message,
    });
  }
});

router.delete('/:id', ...manageInvoices, async (req, res) => {
  try {
    const deleted = await Invoice.deleteById(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Saved invoice not found' });
    return res.status(200).json({ success: true, message: 'Saved invoice deleted successfully' });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete invoice',
      error: error.message,
    });
  }
});

export default router;
