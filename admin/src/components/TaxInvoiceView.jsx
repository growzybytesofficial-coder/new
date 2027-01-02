import { DEFAULT_ADMIN_INVOICE, invoiceFromOrder, invoiceSummary, withStateCode } from '../../../shared/orderInvoice.mjs'
import OrderInvoice from '../../../shared/OrderInvoice.jsx'
import { lookupPin } from '../../../shared/pincode.mjs'
import useLiveRecords from '../hooks/useLiveRecords.js';
import React, { useState, useRef, useEffect } from 'react';
import {
  Printer,
  Download,
  Plus,
  Trash2,
  Edit3,
  Check,
  RotateCcw,
  Search,
  FileText,
  Building2,
  Mail,
  Send,
  Sparkles,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  ChevronDown,
  Layers,
  Copy
} from 'lucide-react';
import { apiFetch } from '../utils/api.js';
import { storeGstRate, resolveIndianStateCode } from '../utils/invoiceTax.js';

export { DEFAULT_ADMIN_INVOICE }

export default function TaxInvoiceView({
  orders = [],
  showToast = () => {},
  selectedOrderForInvoice = null,
  storeSettings = {},
  gstRate = 18
}) {
  const invoicePrintRef = useRef(null);
  const activeGstRate = storeGstRate(gstRate);

  const [draft, setInvoiceData] = useState(() => {
    try {
      const saved = localStorage.getItem('admin_active_invoice');
      if (!saved) return DEFAULT_ADMIN_INVOICE;

      const parsed = JSON.parse(saved);
      const previousSignatory = String(parsed.authorisedSignatoryFor || '');
      const placeOfSupply = parsed.placeOfSupply || parsed.shippingState || parsed.billingState || '';
      const stateCode = resolveIndianStateCode(
        placeOfSupply,
        parsed.billingGstin,
        parsed.stateCode
      ) || resolveIndianStateCode(parsed.shippingState, parsed.billingGstin);
      return {
        ...DEFAULT_ADMIN_INVOICE,
        ...parsed,
        terms: parsed._id ? parsed.terms : DEFAULT_ADMIN_INVOICE.terms,
        ...(parsed.invoiceNumber === 'INV-2026-00109' && parsed.orderId === 'ORD-84920'
          ? { invoiceNumber: DEFAULT_ADMIN_INVOICE.invoiceNumber, orderId: DEFAULT_ADMIN_INVOICE.orderId } : {}),
        processingFee: parsed.processingFee ?? 0,
        placeOfSupply: withStateCode(placeOfSupply, stateCode),
        stateCode: stateCode || '',
        companyAddress: parsed.companyAddress === 'Near Jain Temple, Sadar Bazar, Mathura - 281001, Uttar Pradesh'
          ? DEFAULT_ADMIN_INVOICE.companyAddress
          : parsed.companyAddress || DEFAULT_ADMIN_INVOICE.companyAddress,
        // Always use the current company bank details, including in browsers
        // that still have an older invoice draft cached in local storage.
        bankName: DEFAULT_ADMIN_INVOICE.bankName,
        bankAccountName: DEFAULT_ADMIN_INVOICE.bankAccountName,
        bankAccountNo: DEFAULT_ADMIN_INVOICE.bankAccountNo,
        bankIfsc: DEFAULT_ADMIN_INVOICE.bankIfsc,
        bankBranch: DEFAULT_ADMIN_INVOICE.bankBranch,
        upiId: DEFAULT_ADMIN_INVOICE.upiId,
        authorisedSignatoryFor: previousSignatory.includes('JAIN IT SOLUTIONS')
          ? DEFAULT_ADMIN_INVOICE.authorisedSignatoryFor
          : previousSignatory || DEFAULT_ADMIN_INVOICE.authorisedSignatoryFor
      };
    } catch {
      localStorage.removeItem('admin_active_invoice');
      return DEFAULT_ADMIN_INVOICE;
    }
  });

  const [isEditing, setIsEditing] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const invoiceData = {
    ...draft,
    companyGstin: !draft.companyGstin || draft.companyGstin === '09AAFFJ1234F1Z5'
      ? DEFAULT_ADMIN_INVOICE.companyGstin : draft.companyGstin,
    items: (draft.items || []).map(item => Number(item.taxRate) > 0 ? item : { ...item, taxRate: activeGstRate }),
  };

  const [activeTab, setActiveTab] = useState('preview'); // 'preview', 'editor', 'saved'
  const [savedInvoices, setSavedInvoices, isLoadingInvoices, invoiceError] =
    useLiveRecords('/api/invoices', 'invoices', true);

  const [searchFilter, setSearchFilter] = useState('');
  const [isSendingMail, setIsSendingMail] = useState(false);

  // If passed an order directly (from OrdersView button)
  useEffect(() => {
    if (selectedOrderForInvoice) {
      loadOrderIntoInvoice(selectedOrderForInvoice);
    }
  }, [selectedOrderForInvoice, activeGstRate]);

  useEffect(() => {
    setInvoiceData((previous) => previous.sourceOrderTotal != null
      ? previous
      : {
          ...previous,
          items: previous.items.map((item) => ({ ...item, taxRate: activeGstRate })),
        });
  }, [activeGstRate]);

  // Persist current active invoice
  useEffect(() => {
    localStorage.setItem('admin_active_invoice', JSON.stringify(draft));
  }, [draft]);

  // Load an order into the invoice generator
  const [numberStatus, setNumberStatus] = useState('');
  const requestId = useRef(0);
  const reserveNumbers = async (order) => {
    const token = ++requestId.current;
    setNumberStatus('Loading PDF numbers...');
    try {
      const response = await apiFetch('/api/invoices/numbers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceOrderId: order?._id || order?.orderId, createdAt: order?.createdAt }),
      });
      const data = await response.json();
      if (!response.ok || !data.invoiceNumber || !data.orderId) throw new Error();
      if (token !== requestId.current) return;
      setNumberStatus('');
      return data;
    } catch {
      if (token === requestId.current) setNumberStatus('Could not load PDF numbers. Please reload and try again.');
    }
  };

  const loadOrderIntoInvoice = async (order) => {
    if (!order) return;
    const numbers = await reserveNumbers(order);
    if (!numbers) return;
    const newInvoice = invoiceFromOrder(order, numbers, storeSettings, activeGstRate);
    setInvoiceData(newInvoice);
    showToast(`Loaded Order #${order._id || order.orderId} into Tax Invoice Generator!`, 'success');
  };

  const { totals, invoiceStateCode, placeOfSupplyLabel } = invoiceSummary(invoiceData, activeGstRate);

  // Print Invoice
  const handlePrint = () => {
    window.print();
  };

  // Save Invoice to Registry
  const handleSaveInvoice = async () => {
    if (draft.invoiceNumber === DEFAULT_ADMIN_INVOICE.invoiceNumber && !draft.sourceOrderId && !draft._id && !draft.manualPdf) {
      return showToast('Use Create Blank Invoice or select an order before saving the sample.', 'error');
    }
    const newEntry = {
      ...invoiceData,
      status: 'saved',
      savedAt: new Date().toISOString(),
      invoiceTotal: totals.invoiceTotal,
      walletApplied: totals.walletApplied,
      finalAmount: totals.finalAmount,
      itemCount: invoiceData.items.length
    };

    try {
      const response = await apiFetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEntry),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success || !payload.invoice) {
        throw new Error(payload.message || `Invoice could not be saved (${response.status})`);
      }
      setSavedInvoices(prev => [
        payload.invoice,
        ...prev.filter(invoice => invoice.invoiceNumber !== payload.invoice.invoiceNumber),
      ]);
      showToast(`Tax Invoice #${invoiceData.invoiceNumber} saved to the database!`, 'success');
    } catch (error) {
      showToast(error.message || 'Invoice could not be saved.', 'error');
    }
  };

  const handleDeleteSavedInvoice = async (invoice) => {
    const invoiceId = invoice._id || invoice.id || invoice.invoiceNumber;
    try {
      const response = await apiFetch(`/api/invoices/${encodeURIComponent(invoiceId)}`, { method: 'DELETE' });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || `Invoice delete failed (${response.status})`);
      }
      setSavedInvoices(prev => prev.filter(item => item.invoiceNumber !== invoice.invoiceNumber));
      showToast('Deleted saved invoice record from the database.', 'info');
    } catch (error) {
      showToast(error.message || 'Invoice could not be deleted.', 'error');
    }
  };

  // Add Item Row
  const handleAddItem = () => {
    const newItem = {
      id: String(Date.now()),
      description: 'New Product / Hardware Component',
      hsn: '85258900',
      qty: 1,
      unitPrice: 1000,
      taxRate: activeGstRate
    };
    setInvoiceData({
      ...invoiceData,
      items: [...invoiceData.items, newItem]
    });
  };

  // Remove Item Row
  const handleRemoveItem = (id) => {
    if (invoiceData.items.length <= 1) {
      showToast('An invoice must have at least one line item.', 'error');
      return;
    }
    setInvoiceData({
      ...invoiceData,
      items: invoiceData.items.filter(item => item.id !== id)
    });
  };

  // Update Item field
  const handleItemChange = (id, field, value) => {
    setInvoiceData({
      ...invoiceData,
      items: invoiceData.items.map(item => {
        if (item.id === id) {
          return { ...item, [field]: value };
        }
        return item;
      })
    });
  };

  // Dispatch via Email
  const handleSendEmail = async () => {
    if (!invoiceData.billingEmail) {
      showToast('Please specify a valid customer billing email.', 'error');
      return;
    }
    setIsSendingMail(true);
    try {
      const response = await apiFetch('/api/orders/invoice/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('admin_token') || ''}`
        },
        body: JSON.stringify({
          to: invoiceData.billingEmail,
          customerName: invoiceData.billingName,
          invoiceNumber: invoiceData.invoiceNumber,
          processingFee: totals.processingFee,
          totalAmount: totals.finalAmount,
          invoiceTotal: totals.invoiceTotal,
          walletUsed: totals.walletApplied,
          items: invoiceData.items
        })
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok && data.success) {
        showToast(`Tax invoice successfully emailed to ${invoiceData.billingEmail}!`, 'success');
      } else {
        showToast(data.message || 'Invoice email could not be sent.', 'error');
      }
    } catch (err) {
      showToast(`Invoice email failed: ${err.message}`, 'error');
    } finally {
      setIsSendingMail(false);
    }
  };

  if (numberStatus) return <div role="status" className="p-6">{numberStatus}</div>;

  return (
    <div className="space-y-6">
      
      {/* TOP ACTION & WORKFLOW HEADER */}
      <div className="flex flex-col gap-4 rounded-3xl bg-white p-6 border border-slate-200 shadow-sm md:flex-row md:items-center md:justify-between print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-red-50 p-2 text-red-600 border border-red-100">
              <FileText size={20} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-slate-900 tracking-tight">GST Tax Invoices & Billing Desk</h2>
                <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-black uppercase text-white tracking-wider">
                  Admin Only
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Issue, customize, print & dispatch 100% GST-compliant B2B & Retail tax invoices
              </p>
            </div>
          </div>
        </div>

        {/* Quick Tabs & Print Button */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-2xl bg-slate-100 p-1 border border-slate-200">
            <button
              onClick={() => setActiveTab('preview')}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                activeTab === 'preview' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Print Preview
            </button>
            <button
              onClick={() => setActiveTab('editor')}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'editor' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Edit3 size={13} />
              <span>Invoice Editor</span>
            </button>
            <button
              onClick={() => setActiveTab('saved')}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'saved' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Layers size={13} />
              <span>Saved Invoices ({savedInvoices.length})</span>
            </button>
          </div>

          <button
            onClick={handleSaveInvoice}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition shadow-2xs cursor-pointer"
          >
            <Download size={14} className="text-slate-500" />
            <span>Save Invoice</span>
          </button>

          <button
            onClick={handleSendEmail}
            disabled={isSendingMail}
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-600 transition shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Mail size={14} />
            <span>{isSendingMail ? 'Sending...' : 'Email Buyer'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-2xl bg-red-600 px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-red-700 transition cursor-pointer"
          >
            <Printer size={15} />
            <span>Print / PDF (A4)</span>
          </button>
        </div>
      </div>

      {/* QUICK ORDER SELECTOR BAR */}
      <div className="rounded-3xl bg-white p-5 border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0">
            Generate From Order:
          </span>
          <select
            value={selectedOrderId}
            onChange={(e) => {
              setSelectedOrderId(e.target.value);
              const order = orders.find(o => (o._id === e.target.value || o.orderId === e.target.value));
              if (order) loadOrderIntoInvoice(order);
            }}
            className="w-full md:w-80 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 outline-none focus:border-red-500 focus:bg-white"
          >
            <option value="">-- Choose Existing Order ({orders.length} in DB) --</option>
            {orders.map((o) => (
              <option key={o._id || o.orderId} value={o._id || o.orderId}>
                #{o._id?.slice(-6) || o.orderId} — {o.customerName || o.shippingAddress?.fullName || 'Customer'} (Due ₹{Number(o.payableAmount ?? o.totalAmount).toLocaleString('en-IN')}{Number(o.walletUsed) > 0 ? ` · Wallet ₹${Number(o.walletUsed).toLocaleString('en-IN')}` : ''})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <button
            onClick={() => {
              setInvoiceData(DEFAULT_ADMIN_INVOICE);
              showToast('Reset to default sample invoice', 'info');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
          >
            <RotateCcw size={12} />
            <span>Reset Sample</span>
          </button>
          
          <button
            onClick={async () => {
              const numbers = await reserveNumbers();
              if (!numbers) return;
              setInvoiceData({
                ...DEFAULT_ADMIN_INVOICE,
                ...numbers,
                manualPdf: true,
                items: [
                  {
                    id: String(Date.now()),
                    description: '',
                    hsn: '85258900',
                    qty: 1,
                    unitPrice: 0,
                    taxRate: activeGstRate
                  }
                ]
              });
              setActiveTab('editor');
              showToast('Created blank invoice template. Fill in details!', 'success');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-800 transition cursor-pointer"
          >
            <Plus size={13} />
            <span>Create Blank Invoice</span>
          </button>
        </div>
      </div>

      {/* TAB 1: SAVED INVOICES LIST */}
      {activeTab === 'saved' && (
        <div className="rounded-3xl bg-white p-6 border border-slate-200 shadow-sm print:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-base font-black text-slate-900">Saved Invoices Registry</h3>
              <p className="text-xs text-slate-500">History of all GST Tax Invoices created from this administration panel</p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
              <input
                type="text"
                placeholder="Search Invoice #, Buyer, GSTIN..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3.5 py-2 text-xs font-semibold focus:border-red-500 outline-none"
              />
            </div>
          </div>

          {invoiceError && <p role="alert" className="text-sm text-red-700">{invoiceError}</p>}
          {isLoadingInvoices && savedInvoices.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 p-10 text-center text-sm font-semibold text-slate-500">
              Loading invoices from database...
            </div>
          ) : savedInvoices.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center">
              <FileText size={36} className="mx-auto text-slate-300 mb-3" />
              <p className="text-sm font-bold text-slate-700">No Invoices Saved in Registry Yet</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Generate and click "Save Invoice" on any bill to maintain historical tax records here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="p-3.5">Invoice #</th>
                    <th className="p-3.5">Date</th>
                    <th className="p-3.5">Buyer / Firm</th>
                    <th className="p-3.5">GSTIN</th>
                    <th className="p-3.5">Items</th>
                    <th className="p-3.5">Total Amount</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                  {savedInvoices
                    .filter(inv => {
                      const q = searchFilter.toLowerCase();
                      return (
                        inv.invoiceNumber?.toLowerCase().includes(q) ||
                        inv.billingName?.toLowerCase().includes(q) ||
                        inv.billingCompany?.toLowerCase().includes(q) ||
                        inv.billingGstin?.toLowerCase().includes(q)
                      );
                    })
                    .map((inv) => (
                      <tr key={inv._id || inv.id || inv.invoiceNumber} className="hover:bg-slate-50/80 transition">
                        <td className="p-3.5 font-mono font-bold text-slate-900">{inv.invoiceNumber}</td>
                        <td className="p-3.5 text-slate-500">{inv.invoiceDate}</td>
                        <td className="p-3.5">
                          <div className="font-bold text-slate-900">{inv.billingName}</div>
                          {inv.billingCompany && <div className="text-[10px] text-slate-400">{inv.billingCompany}</div>}
                        </td>
                        <td className="p-3.5 font-mono text-[11px]">{inv.billingGstin || 'Unregistered'}</td>
                        <td className="p-3.5">{inv.items?.length || 1} Products</td>
                        <td className="p-3.5 font-bold text-slate-900">₹{inv.finalAmount?.toLocaleString('en-IN')}</td>
                        <td className="p-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                const source = inv.sourceOrderId && orders.find(order =>
                                  (order._id || order.orderId) === inv.sourceOrderId
                                );
                                setInvoiceData(source ? {
                                  ...inv,
                                  billingCompany: inv.billingCompany || source.billingAddress?.company || source.companyName,
                                  shippingCompany: inv.shippingCompany || source.companyName,
                                } : inv);
                                setActiveTab('preview');
                                showToast(`Loaded Invoice #${inv.invoiceNumber}`, 'success');
                              }}
                              className="rounded-lg bg-slate-100 hover:bg-slate-200 p-1.5 text-slate-700 transition cursor-pointer"
                              title="Open & Preview"
                            >
                              <FileText size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteSavedInvoice(inv)}
                              className="rounded-lg bg-red-50 hover:bg-red-100 p-1.5 text-red-600 transition cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INVOICE FORM EDITOR */}
      {activeTab === 'editor' && (
        <div className="rounded-3xl bg-white p-6 md:p-8 border border-slate-200 shadow-sm space-y-8 print:hidden">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-lg font-black text-slate-900">Live Tax Invoice Data Editor</h3>
            <p className="text-xs text-slate-500 font-medium">
              Item rates include GST. GST is shown separately without changing item rates, using seller and place-of-supply states.
            </p>
          </div>

          {/* Section 1: Company / Seller Info */}
          <div className="space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Building2 size={14} className="text-red-600" />
              <span>Seller Business Details</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Company / Firm Name</label>
                <input
                  type="text"
                  value={invoiceData.companyName}
                  onChange={(e) => setInvoiceData({ ...invoiceData, companyName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Tagline</label>
                <input
                  type="text"
                  value={invoiceData.companyTagline}
                  onChange={(e) => setInvoiceData({ ...invoiceData, companyTagline: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Seller GSTIN</label>
                <input
                  type="text"
                  value={invoiceData.companyGstin}
                  onChange={(e) => setInvoiceData({ ...invoiceData, companyGstin: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-mono font-bold text-slate-800"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Business Address</label>
                <input
                  type="text"
                  value={invoiceData.companyAddress}
                  onChange={(e) => setInvoiceData({ ...invoiceData, companyAddress: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-semibold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Support Phone & Email</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={invoiceData.companyPhone}
                    onChange={(e) => setInvoiceData({ ...invoiceData, companyPhone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs font-bold text-slate-800"
                  />
                  <input
                    type="text"
                    value={invoiceData.companyEmail}
                    onChange={(e) => setInvoiceData({ ...invoiceData, companyEmail: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs font-bold text-slate-800"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Invoice Meta */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <FileText size={14} className="text-red-600" />
              <span>Invoice Numbers & Dates</span>
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Invoice Number</label>
                <input
                  type="text"
                  value={invoiceData.invoiceNumber}
                  onChange={(e) => setInvoiceData({ ...invoiceData, invoiceNumber: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-mono font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Invoice Date</label>
                <input
                  type="text"
                  value={invoiceData.invoiceDate}
                  onChange={(e) => setInvoiceData({ ...invoiceData, invoiceDate: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Order Ref ID</label>
                <input
                  type="text"
                  value={invoiceData.orderId}
                  onChange={(e) => setInvoiceData({ ...invoiceData, orderId: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Place of Supply</label>
                <input
                  type="text"
                  value={invoiceData.placeOfSupply}
                  onChange={(e) => setInvoiceData({ ...invoiceData, placeOfSupply: e.target.value, stateCode: resolveIndianStateCode(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-bold text-slate-800"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Buyer & Consignee */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
              Billed To (Buyer Information)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Customer / Contact Name</label>
                <input
                  type="text"
                  value={invoiceData.billingName}
                  onChange={(e) => setInvoiceData({ ...invoiceData, billingName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Company / Trade Name</label>
                <input
                  type="text"
                  value={invoiceData.billingCompany}
                  onChange={(e) => setInvoiceData({ ...invoiceData, billingCompany: e.target.value })}
                  placeholder="Optional B2B Firm"
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Buyer GSTIN</label>
                <input
                  type="text"
                  value={invoiceData.billingGstin}
                  onChange={(e) => setInvoiceData({ ...invoiceData, billingGstin: e.target.value })}
                  placeholder="15-digit GSTIN"
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-mono font-bold text-slate-800"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Billing Street Address</label>
                <input
                  type="text"
                  value={invoiceData.billingStreet}
                  onChange={(e) => setInvoiceData({ ...invoiceData, billingStreet: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-semibold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">City, State & PIN</label>
                <input
                  type="text"
                  value={invoiceData.billingCityPin}
                  onChange={e => {
                    const value = e.target.value
                    const pin = value.match(/\b(\d{6})$/)?.[1]
                    const place = pin && !invoiceData.billingCityPin?.endsWith(pin) && lookupPin(pin)
                    setInvoiceData({ ...invoiceData, billingCityPin: place ? place.city + ', ' + place.state + ' - ' + pin : value,
                      billingState: place ? place.state : invoiceData.billingState })
                  }}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-semibold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Buyer Phone</label>
                <input
                  type="text"
                  value={invoiceData.billingPhone}
                  onChange={(e) => setInvoiceData({ ...invoiceData, billingPhone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Buyer Email</label>
                <input
                  type="email"
                  value={invoiceData.billingEmail}
                  onChange={(e) => setInvoiceData({ ...invoiceData, billingEmail: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-bold text-slate-800"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Line Items Table */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                Invoice Products & Pricing
              </h4>
              <button
                type="button"
                onClick={handleAddItem}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 text-red-700 px-3 py-1.5 text-xs font-bold hover:bg-red-100 transition cursor-pointer"
              >
                <Plus size={14} />
                <span>Add Product Row</span>
              </button>
            </div>

            <div className="space-y-3">
              {invoiceData.items.map((item, idx) => {
                const tax = totals.itemTaxAmounts[idx] || 0;
                const lineTotal = totals.itemGrossAmounts[idx] || 0;
                return (
                  <div key={item.id || idx} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-slate-700 uppercase">Item #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        className="text-red-500 hover:text-red-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={13} />
                        <span>Remove</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
                      <div className="sm:col-span-3">
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">Product Description / Specifications</label>
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => handleItemChange(item.id, 'description', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white p-2 text-xs font-bold text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">HSN / SAC</label>
                        <input
                          type="text"
                          value={item.hsn}
                          onChange={(e) => handleItemChange(item.id, 'hsn', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white p-2 text-xs font-mono font-bold text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">Quantity</label>
                        <input
                          type="number"
                          min="1"
                          value={item.qty}
                          onChange={(e) => handleItemChange(item.id, 'qty', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white p-2 text-xs font-bold text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">Unit Price (₹)</label>
                        <input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => handleItemChange(item.id, 'unitPrice', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white p-2 text-xs font-bold text-slate-800"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold text-slate-600 pt-1 border-t border-slate-200/60">
                      <span>GST included ({item.taxRate ?? activeGstRate}%): ₹{tax.toFixed(2)}</span>
                      <span className="text-slate-900">Line total (GST inclusive): ₹{lineTotal.toFixed(2)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <button
              onClick={() => setActiveTab('preview')}
              className="rounded-2xl bg-slate-900 px-6 py-3 text-xs font-bold text-white hover:bg-red-600 transition shadow-md cursor-pointer"
            >
              Switch to Live Preview & Print
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: THE PRINTABLE TAX INVOICE CANVAS */}
      {(activeTab === 'preview' || activeTab === 'editor') && (
        <div className="flex justify-center">
          <OrderInvoice {...{ invoiceData, totals, invoiceStateCode, placeOfSupplyLabel, invoicePrintRef }} />
        </div>
      )}

      {/* PRINT CSS STYLES */}
      <style>{`
        @page { size: A4; margin: 9mm; }
        @media print {
          #tax-invoice-printable tr, #tax-invoice-printable .rounded-xl { break-inside: avoid; }
          #tax-invoice-printable .p-2\\.5 { padding: 5px; }
          #tax-invoice-printable .mt-8 { margin-top: 14px; }
          #tax-invoice-printable .py-6 { padding-block: 12px; }
          body {
            background-color: white !important;
            color: black !important;
          }
          #tax-invoice-printable,
          #tax-invoice-printable * {
            visibility: visible;
          }
          #tax-invoice-printable {
            position: absolute;
            left: 0;
            top: 0;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }
        }
      `}</style>
    </div>
  );
}
