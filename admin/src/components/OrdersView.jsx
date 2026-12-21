import React, { useState } from 'react';
import {
  ShoppingBag,
  Search,
  SlidersHorizontal,
  Calendar,
  Phone,
  Mail,
  MapPin,
  Trash2,
  X,
  FileText,
  Printer,
  Truck,
  MessageSquare,
  Download,
  Upload
} from 'lucide-react';
import ExportModal from './ExportModal.jsx';
import ImportModal from './ImportModal.jsx';
import BulkActionBar from './BulkActionBar.jsx';
import Pagination from './Pagination.jsx';
import { orderExportColumns } from '../utils/dataTransfer.js';
import { apiFetch } from '../utils/api.js';
import useAdminPageSize from '../hooks/useAdminPageSize.js';

export default function OrdersView({
  orders,
  setOrders,
  isFetchingOrders,
  orderSearchTerm,
  setOrderSearchTerm,
  orderStatusFilter,
  setOrderStatusFilter,
  updateOrderStatus,
  deleteOrder,
  showToast,
  onGenerateTaxInvoice
}) {
  const [selectedOrderForInvoice, setSelectedOrderForInvoice] = useState(null);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [privateNote, setPrivateNote] = useState('');
  const [shipmozoConnected, setShipmozoConnected] = useState(false);
  const [shipmozoBusy, setShipmozoBusy] = useState(false);
  const [shipmozoPackage, setShipmozoPackage] = useState({ city: '', state: '', weight: 500, length: 10, width: 10, height: 5 });
  const [aiSensyConfigured, setAiSensyConfigured] = useState(false);
  const [aiSensyCampaign, setAiSensyCampaign] = useState('');
  const [aiSensyParams, setAiSensyParams] = useState('');
  const [aiSensyBusy, setAiSensyBusy] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useAdminPageSize(10);
  const selectedOrderTotal = Number(selectedOrderForInvoice?.totalAmount) || 0;
  const selectedOrderWalletUsed = Number(selectedOrderForInvoice?.walletUsed) || 0;
  const storedPayableAmount = Number(selectedOrderForInvoice?.payableAmount);
  const selectedOrderPayable = selectedOrderForInvoice?.payableAmount != null && Number.isFinite(storedPayableAmount)
    ? Math.max(0, storedPayableAmount)
    : Math.max(0, selectedOrderTotal - selectedOrderWalletUsed);

  // Export / Import modal states
  const [showExportModal, setShowExportModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedOrderIds, setSelectedOrderIds] = useState([]);
  const [sortOption, setSortOption] = useState('default');

  React.useEffect(() => {
    apiFetch('/api/shipmozo/status')
      .then((response) => response.json())
      .then((data) => setShipmozoConnected(Boolean(data.success && data.connected)))
      .catch(() => setShipmozoConnected(false));
    apiFetch('/api/aisensy/config')
      .then((response) => response.json())
      .then((data) => {
        setAiSensyConfigured(Boolean(data.success && data.connected));
        setAiSensyCampaign(data.campaignName || '');
      })
      .catch(() => setAiSensyConfigured(false));
  }, []);

  // Search/Filter logic
  const filteredOrders = orders.filter((o) => {
    const customerField = (o.customerName || '').toLowerCase();
    const emailField = (o.customerEmail || '').toLowerCase();
    const phoneField = (o.customerPhone || '').toLowerCase();
    const idField = (o.orderId || '').toLowerCase();
    const term = orderSearchTerm.toLowerCase();

    const matchesSearch = 
      customerField.includes(term) || 
      emailField.includes(term) || 
      phoneField.includes(term) || 
      idField.includes(term);

    const matchesStatus = orderStatusFilter === 'All' || o.status === orderStatusFilter;

    return matchesSearch && matchesStatus;
  }).sort((a, b) => {
    if (sortOption === 'customer-asc') return (a.customerName || '').localeCompare(b.customerName || '', undefined, { sensitivity: 'base' });
    if (sortOption === 'customer-desc') return (b.customerName || '').localeCompare(a.customerName || '', undefined, { sensitivity: 'base' });
    if (sortOption === 'order-asc') return (a.orderId || '').localeCompare(b.orderId || '', undefined, { numeric: true, sensitivity: 'base' });
    if (sortOption === 'order-desc') return (b.orderId || '').localeCompare(a.orderId || '', undefined, { numeric: true, sensitivity: 'base' });
    if (sortOption === 'amount-desc') return (Number(b.totalAmount) || 0) - (Number(a.totalAmount) || 0);
    if (sortOption === 'amount-asc') return (Number(a.totalAmount) || 0) - (Number(b.totalAmount) || 0);
    return 0;
  });

  // Pagination logic
  const totalItems = filteredOrders.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentOrders = filteredOrders.slice(indexOfFirstItem, indexOfLastItem);
  
  React.useEffect(() => {
    const visibleIds = new Set(filteredOrders.map(order => order._id));
    setSelectedOrderIds(prev => prev.filter(id => visibleIds.has(id)));
  }, [orders, orderSearchTerm, orderStatusFilter, sortOption]);

  const toggleOrderSelection = (id) => {
    setSelectedOrderIds(prev => prev.includes(id) ? prev.filter(itemId => itemId !== id) : [...prev, id]);
  };

  const toggleAllOrders = () => {
    const visibleIds = currentOrders.map(order => order._id);
    const allSelected = visibleIds.length > 0 && visibleIds.every(id => selectedOrderIds.includes(id));
    setSelectedOrderIds(prev => allSelected
      ? prev.filter(id => !visibleIds.includes(id))
      : [...new Set([...prev, ...visibleIds])]);
  };

  const handleBulkDeleteOrders = async () => {
    if (!selectedOrderIds.length || !window.confirm(`Delete ${selectedOrderIds.length} selected order(s)? This cannot be undone.`)) return;
    await Promise.all(selectedOrderIds.map(id => deleteOrder(id, false)));
    setSelectedOrderIds([]);
  };

  const handleBulkUpdateOrders = async () => {
    if (!selectedOrderIds.length) return;
    const value = window.prompt('Set order status: Pending, Processing, Shipped, Delivered, or Cancelled');
    if (!value) return;
    const allowedStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!allowedStatuses.includes(value.trim().toLowerCase())) return;
    const normalized = value.trim();
    const status = normalized[0].toUpperCase() + normalized.slice(1).toLowerCase();
    await Promise.all(selectedOrderIds.map(id => updateOrderStatus(id, status)));
    setSelectedOrderIds([]);
  };

  const openInvoiceModal = (order) => {
    setSelectedOrderForInvoice(order);
    setTrackingNumber(order.trackingNumber || '');
    setPrivateNote(order.privateNote || '');
    setShipmozoPackage({
      city: order.shipmozoPackage?.city || '',
      state: order.shipmozoPackage?.state || '',
      weight: order.shipmozoPackage?.weight || 500,
      length: order.shipmozoPackage?.length || 10,
      width: order.shipmozoPackage?.width || 10,
      height: order.shipmozoPackage?.height || 5,
    });
    setAiSensyParams('');
  };

  const runShipmozoAction = async (action, body) => {
    if (!selectedOrderForInvoice) return null;
    const labelWindow = action === 'label' ? window.open('', '_blank') : null;
    if (action === 'label' && !labelWindow) {
      showToast('Allow pop-ups to open the shipping label.', 'error');
      return null;
    }
    setShipmozoBusy(true);
    try {
      const response = await apiFetch(`/api/shipmozo/orders/${encodeURIComponent(selectedOrderForInvoice._id)}/${action}`, {
        method: action === 'label' ? 'GET' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || `Shipmozo ${action} failed`);
      if (data.order) {
        setOrders((current) => current.map((order) => order._id === data.order._id ? data.order : order));
        setSelectedOrderForInvoice(data.order);
        setTrackingNumber(data.order.trackingNumber || '');
      }
      if (action === 'label') {
        if (!data.label) throw new Error('Shipmozo did not return a label');
        const labelData = data.label.startsWith('data:') ? data.label : `data:image/png;base64,${data.label}`;
        labelWindow.location.href = labelData;
      } else if (action === 'track') {
        showToast(`Tracking updated: ${data.tracking?.current_status || 'Status refreshed'}`);
      } else {
        showToast(`Shipmozo ${action.replace('-', ' ')} completed`);
      }
      return data;
    } catch (error) {
      if (labelWindow) labelWindow.close();
      showToast(error.message || 'Shipmozo request failed', 'error');
      return null;
    } finally {
      setShipmozoBusy(false);
    }
  };

  const pushOrderToShipmozo = () => runShipmozoAction('push', shipmozoPackage);

  const sendAiSensyUpdate = async () => {
    if (!selectedOrderForInvoice) return;
    setAiSensyBusy(true);
    try {
      const templateParams = aiSensyParams.trim()
        ? aiSensyParams.split(',').map((value) => value.trim())
        : [];
      const response = await apiFetch(`/api/aisensy/orders/${encodeURIComponent(selectedOrderForInvoice._id)}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateParams }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'WhatsApp message could not be queued');
      if (data.order) {
        setOrders((current) => current.map((order) => order._id === data.order._id ? data.order : order));
        setSelectedOrderForInvoice(data.order);
      }
      showToast('AiSensy accepted the WhatsApp message for sending');
    } catch (error) {
      showToast(error.message || 'WhatsApp message could not be sent', 'error');
    } finally {
      setAiSensyBusy(false);
    }
  };

  const handleSaveInvoiceDetails = async () => {
    if (!selectedOrderForInvoice) return;
    try {
      const response = await apiFetch(`/api/orders/${encodeURIComponent(selectedOrderForInvoice._id)}/details`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackingNumber, privateNote }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success || !payload.order) {
        throw new Error(payload.message || `Order details could not be saved (${response.status})`);
      }

      setOrders(prev => prev.map(order => (
        order._id === selectedOrderForInvoice._id ? payload.order : order
      )));
      showToast(`Invoice tracking updated for order ${selectedOrderForInvoice.orderId}`);
      setSelectedOrderForInvoice(null);
    } catch (error) {
      showToast(error.message || 'Order details could not be saved.', 'error');
    }
  };

  const triggerPrint = () => {
    if (!selectedOrderForInvoice) return;

    const o = selectedOrderForInvoice;
    const orderTotal = Number(o.totalAmount) || 0;
    const walletUsed = Number(o.walletUsed) || 0;
    const storedPayable = Number(o.payableAmount);
    const payableAmount = o.payableAmount != null && Number.isFinite(storedPayable)
      ? Math.max(0, storedPayable)
      : Math.max(0, orderTotal - walletUsed);
    const dateStr = new Date(o.createdAt || Date.now()).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    const itemsRows = (o.items || []).map((it, idx) => {
      const lineSubtotal = (it.price * it.qty);
      return `
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 8px 10px; color: #64748b; font-family: monospace;">${idx + 1}</td>
          <td style="padding: 8px 10px; font-weight: 700; color: #0f172a;">${it.name || 'Product'}</td>
          <td style="padding: 8px 10px; text-align: center; font-family: monospace;">₹${Number(it.price || 0).toLocaleString('en-IN')}</td>
          <td style="padding: 8px 10px; text-align: center; font-weight: 700;">${it.qty || 1}</td>
          <td style="padding: 8px 10px; text-align: right; font-family: monospace; font-weight: 700;">₹${lineSubtotal.toLocaleString('en-IN')}</td>
        </tr>
      `;
    }).join('');

    const taxableVal = Math.max(0, orderTotal - 49);

    const printHTML = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Invoice - ${o.orderId || 'Order'}</title>
          <style>
            @page {
              size: A4;
              margin: 12mm;
            }
            * {
              box-sizing: border-box;
            }
            body {
              font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              color: #0f172a;
              margin: 0;
              padding: 0;
              font-size: 12px;
              line-height: 1.4;
              background: #fff;
            }
            .invoice-card {
              max-width: 800px;
              margin: 0 auto;
              padding: 24px;
            }
            .header {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              border-bottom: 2px solid #e2e8f0;
              padding-bottom: 16px;
              margin-bottom: 20px;
            }
            .brand-name {
              font-size: 22px;
              font-weight: 900;
              color: #c8102e;
              letter-spacing: 0.5px;
              margin: 0;
            }
            .brand-tagline {
              font-size: 9px;
              font-weight: 700;
              text-transform: uppercase;
              color: #64748b;
              letter-spacing: 1px;
              margin-top: 2px;
            }
            .brand-contact {
              font-size: 11px;
              color: #64748b;
              margin-top: 8px;
              line-height: 1.5;
            }
            .badge {
              display: inline-block;
              background: #f1f5f9;
              border: 1px solid #cbd5e1;
              padding: 4px 10px;
              border-radius: 6px;
              font-size: 10px;
              font-weight: 800;
              text-transform: uppercase;
              color: #334155;
            }
            .order-meta {
              text-align: right;
              margin-top: 10px;
              font-size: 11px;
            }
            .order-ref {
              font-weight: 900;
              color: #c8102e;
            }
            .grid-2 {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 16px;
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 12px;
              padding: 16px;
              margin-bottom: 20px;
            }
            .section-label {
              font-size: 9px;
              font-weight: 800;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              color: #94a3b8;
              margin-bottom: 4px;
            }
            .cust-name {
              font-size: 14px;
              font-weight: 800;
              color: #0f172a;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 20px;
            }
            th {
              background: #f1f5f9;
              border-bottom: 2px solid #cbd5e1;
              padding: 8px 10px;
              text-align: left;
              font-size: 10px;
              font-weight: 800;
              text-transform: uppercase;
              color: #475569;
            }
            .totals-container {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              border-top: 1px solid #e2e8f0;
              padding-top: 16px;
            }
            .thankyou-note {
              max-width: 320px;
              font-style: italic;
              color: #64748b;
              font-size: 11px;
            }
            .totals-table {
              width: 220px;
              font-size: 12px;
            }
            .totals-row {
              display: flex;
              justify-content: space-between;
              padding: 3px 0;
              color: #475569;
              font-weight: 600;
            }
            .grand-total {
              border-top: 2px dashed #cbd5e1;
              padding-top: 6px;
              margin-top: 6px;
              font-size: 14px;
              font-weight: 900;
              color: #c8102e;
            }
          </style>
        </head>
        <body>
          <div class="invoice-card">
            <div class="header">
              <div>
                <h1 class="brand-name">IT SAATHI</h1>
                <div class="brand-tagline">Smart Tech, Trusted Service</div>
                <div class="brand-contact">
                  <div>CCTV, networking, adapters & wiring range</div>
                  <div>Phone: +91 80060 33345</div>
                  <div>Email: Support@itsaathi.com</div>
                </div>
              </div>
              <div style="text-align: right;">
                <span class="badge">Commercial Tax Invoice</span>
                <div class="order-meta">
                  <div>Order Ref: <span class="order-ref">${o.orderId || ''}</span></div>
                  <div>Date: ${dateStr}</div>
                  <div>Status: <strong>${o.status || 'Processing'}</strong></div>
                </div>
              </div>
            </div>

            <div class="grid-2">
              <div>
                <div class="section-label">Billing / Shipping Consignee</div>
                <div class="cust-name">${o.customerName || 'Valued Customer'}</div>
                <div style="color: #475569; margin-top: 4px;">
                  <div>Mobile: ${o.customerPhone || 'N/A'}</div>
                  <div>Email: ${o.customerEmail || 'N/A'}</div>
                </div>
              </div>
              <div>
                <div class="section-label">Delivery Destination Address</div>
                <div style="color: #334155; font-weight: 600; font-style: italic; line-height: 1.4;">
                  ${o.shippingAddress || 'N/A'}
                  ${o.shippingPincode ? `<br/>Pincode: ${o.shippingPincode}` : ''}
                </div>
              </div>
            </div>

            <table>
              <thead>
                <tr>
                  <th style="width: 40px;">S.No</th>
                  <th>Product Specification</th>
                  <th style="text-align: center;">Unit Price</th>
                  <th style="text-align: center;">Qty</th>
                  <th style="text-align: right;">Net Subtotal</th>
                </tr>
              </thead>
              <tbody>
                ${itemsRows}
              </tbody>
            </table>

            <div class="totals-container">
              <div class="thankyou-note">
                Thank you for doing business with IT SAATHI! All technical claims are subject to warranty stamps.
              </div>
              <div class="totals-table">
                <div class="totals-row">
                  <span>Taxable Value:</span>
                  <span style="font-family: monospace;">₹${taxableVal.toLocaleString('en-IN')}</span>
                </div>
                <div class="totals-row">
                  <span>GST (CGST/SGST):</span>
                  <span style="font-family: monospace;">₹49</span>
                </div>
                <div class="totals-row">
                  <span>Order total before wallet:</span>
                  <span style="font-family: monospace;">₹${orderTotal.toLocaleString('en-IN')}</span>
                </div>
                ${walletUsed > 0 ? `
                  <div class="totals-row">
                    <span>Wallet applied:</span>
                    <span style="font-family: monospace;">-₹${walletUsed.toLocaleString('en-IN')}</span>
                  </div>
                ` : ''}
                <div class="totals-row grand-total">
                  <span>Grand Total / Amount Due:</span>
                  <span style="font-family: monospace;">₹${payableAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 250);
            };
          </script>
        </body>
      </html>
    `;

    // Try popup window first
    try {
      const printWin = window.open('', '_blank', 'width=850,height=900,scrollbars=yes');
      if (printWin) {
        printWin.document.open();
        printWin.document.write(printHTML);
        printWin.document.close();
        return;
      }
    } catch (e) {
      console.warn('Popup window error or blocked:', e);
    }

    // Fallback iframe print
    let iframe = document.getElementById('printable-invoice-iframe');
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.id = 'printable-invoice-iframe';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0px';
      iframe.style.height = '0px';
      iframe.style.border = 'none';
      document.body.appendChild(iframe);
    }

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(printHTML);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }, 400);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Orders Processing Desk</h1>
          <p className="text-slate-500 text-sm">
            Track order dispatch, print commercial invoices, register shipping tracking IDs, and cancel transactions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowExportModal(true)}
            className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs py-2.5 px-3.5 flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0 transition"
            title="Export orders to CSV or JSON"
          >
            <Download size={14} className="text-red-600" />
            <span>Export</span>
          </button>

          <button
            onClick={() => setShowImportModal(true)}
            className="rounded-xl border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-700 font-bold text-xs py-2.5 px-3.5 flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0 transition"
            title="Import orders from CSV or JSON"
          >
            <Upload size={14} />
            <span>Import CSV</span>
          </button>
        </div>
      </div>

      {/* Filters and search panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search orders by ID, Name, Phone or Email..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-xs font-semibold text-slate-800 transition focus:border-red-500 focus:outline-none"
              value={orderSearchTerm}
              onChange={(e) => {
                setOrderSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal size={14} className="text-slate-400" />
            <select
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 bg-white focus:outline-none"
              value={orderStatusFilter}
              onChange={(e) => {
                setOrderStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All">All Tracking States</option>
              <option value="Pending">Pending</option>
              <option value="Processing">Processing</option>
              <option value="Shipped">Shipped</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <select
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 bg-white focus:outline-none"
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Sort orders"
            >
              <option value="default">Default Order</option>
              <option value="customer-asc">Customer Name: A-Z</option>
              <option value="customer-desc">Customer Name: Z-A</option>
              <option value="order-asc">Order ID: A-Z</option>
              <option value="order-desc">Order ID: Z-A</option>
              <option value="amount-desc">Amount: High-Low</option>
              <option value="amount-asc">Amount: Low-High</option>
            </select>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <BulkActionBar
          selectedCount={selectedOrderIds.length}
          totalCount={currentOrders.length}
          allSelected={currentOrders.length > 0 && currentOrders.every(order => selectedOrderIds.includes(order._id))}
          onToggleAll={toggleAllOrders}
          onClear={() => setSelectedOrderIds([])}
          onDelete={handleBulkDeleteOrders}
          onUpdate={handleBulkUpdateOrders}
          updateLabel="Bulk Status"
        />
        {isFetchingOrders && orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="animate-spin h-8 w-8 rounded-full border-4 border-slate-200 border-t-red-600 mb-3" />
            <p className="text-xs font-bold text-slate-500">Retrieving checkout orders dataset...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-20 text-center">
            <ShoppingBag className="mx-auto text-slate-300 mb-4" size={40} />
            <h3 className="text-sm font-bold text-slate-900">No Orders Found</h3>
            <p className="text-xs text-slate-400 mt-1">
              Either no checkouts have been placed yet, or search criteria is too specific.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50 font-bold uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-4">Select</th>
                  <th className="px-5 py-4">Order ID & Date</th>
                  <th className="px-5 py-4">Customer Details</th>
                  <th className="px-5 py-4">Hardware Items</th>
                  <th className="px-5 py-4">Order Total / Due</th>
                  <th className="px-5 py-4">Tracking Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {currentOrders.map((o) => {
                  let statusColor = 'bg-slate-100 text-slate-700';
                  if (o.status === 'Pending') statusColor = 'bg-amber-100 text-amber-700';
                  else if (o.status === 'Processing') statusColor = 'bg-indigo-100 text-indigo-700';
                  else if (o.status === 'Shipped') statusColor = 'bg-sky-100 text-sky-700';
                  else if (o.status === 'Delivered') statusColor = 'bg-emerald-100 text-emerald-700';
                  else if (o.status === 'Cancelled') statusColor = 'bg-red-100 text-red-700';

                  return (
                    <tr key={o._id} className="hover:bg-slate-50/50 transition items-start align-top">
                      <td className="px-5 py-4">
                        <input
                          type="checkbox"
                          checked={selectedOrderIds.includes(o._id)}
                          onChange={() => toggleOrderSelection(o._id)}
                          aria-label={`Select order ${o.orderId}`}
                          className="h-4 w-4 accent-red-600"
                        />
                      </td>
                      {/* Order Ref */}
                      <td className="px-5 py-4">
                        <div className="font-bold text-red-700">{o.orderId}</div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1 mt-1">
                          <Calendar size={10} />
                          {new Date(o.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </div>
                        {o.trackingNumber && (
                          <div className="mt-1.5 flex items-center gap-1 text-[10px] text-sky-700 font-bold">
                            <Truck size={10} />
                            <span>{o.trackingNumber}</span>
                          </div>
                        )}
                      </td>

                      {/* Customer Details */}
                      <td className="px-5 py-4 space-y-1">
                        <div className="font-black text-slate-900 leading-tight">{o.customerName}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Phone size={10} />
                          <a href={`tel:${o.customerPhone}`} className="hover:underline">{o.customerPhone}</a>
                        </div>
                        {o.alternatePhone && <div className="text-[10px] text-slate-500">Alt: <a href={`tel:${o.alternatePhone}`} className="hover:underline">{o.alternatePhone}</a></div>}
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Mail size={10} />
                          <span className="truncate max-w-[150px]">{o.customerEmail}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-start gap-1 max-w-[180px] leading-tight mt-0.5">
                          <MapPin size={10} className="shrink-0 mt-0.5" />
                          <span className="line-clamp-2 italic">
                            {[o.shippingAddress, o.nearestLandmark && `Landmark: ${o.nearestLandmark}`, o.shippingArea, o.shippingState, o.shippingPincode].filter(Boolean).join(', ')}
                          </span>
                        </div>
                      </td>

                      {/* Items */}
                      <td className="px-5 py-4">
                        <div className="max-w-[200px] divide-y divide-slate-100">
                          {o.items && o.items.map((it, idx) => (
                            <div key={idx} className="py-1 flex justify-between gap-3 font-semibold text-slate-700 text-[11px]">
                              <span className="truncate max-w-[140px]" title={it.name}>
                                {it.qty}x {it.name}
                              </span>
                              <span className="text-slate-400 shrink-0 font-mono">₹{(it.price * it.qty).toLocaleString('en-IN')}</span>
                            </div>
                          ))}
                        </div>
                      </td>

                      {/* Grand Total */}
                      <td className="px-5 py-4">
                        <div className="font-black text-slate-900 text-sm">₹{o.totalAmount.toLocaleString('en-IN')}</div>
                        <div className="text-[10px] uppercase font-bold text-slate-400 mt-1">{o.paymentMethod || 'COD'}</div>
                        {Number(o.walletUsed) > 0 && (
                          <div className="mt-1 text-[10px] font-bold text-emerald-700">
                            Wallet used: ₹{Number(o.walletUsed).toLocaleString('en-IN')}
                          </div>
                        )}
                        {Number(o.walletUsed) > 0 && (
                          <div className="text-[10px] font-bold text-slate-500">
                            Due: ₹{Number(o.payableAmount ?? o.totalAmount).toLocaleString('en-IN')}
                          </div>
                        )}
                        {Number(o.cashbackReward) > 0 && (
                          <div className="text-[10px] font-bold text-amber-700">
                            Cashback after delivery: ₹{Number(o.cashbackReward).toLocaleString('en-IN')}
                          </div>
                        )}
                        {o.couponApplied && (
                          <div className="text-[10px] font-bold text-emerald-700 mt-1">Coupon: {o.couponApplied}</div>
                        )}
                      </td>

                      {/* Tracking Status */}
                      <td className="px-5 py-4 space-y-1.5">
                        <span className={`inline-flex px-2 py-0.5 text-[10px] font-bold rounded-full ${statusColor}`}>
                          {o.status}
                        </span>
                        
                        <select
                          value={o.status}
                          onChange={(e) => updateOrderStatus(o._id, e.target.value)}
                          className="block w-full text-[11px] font-bold border border-slate-200 bg-slate-50 rounded-lg p-1 px-1.5 focus:border-red-500 focus:outline-none focus:bg-white"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Processing">Processing</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>

                      {/* Invoice & Delete Actions */}
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {onGenerateTaxInvoice && (
                            <button
                              onClick={() => onGenerateTaxInvoice(o)}
                              className="inline-flex items-center gap-1 h-8 px-2 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 transition shadow-2xs font-bold text-[11px] cursor-pointer"
                              title="Generate Official GST Tax Invoice"
                            >
                              <FileText size={12} />
                              <span className="hidden sm:inline">Tax Bill</span>
                            </button>
                          )}
                          <button
                            onClick={() => openInvoiceModal(o)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-900 transition shadow-2xs"
                            title="Quick Print Slip"
                          >
                            <Printer size={13} />
                          </button>
                          <button
                            onClick={() => deleteOrder(o._id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 hover:border-red-200 hover:text-red-600 transition shadow-2xs"
                            title="Delete Order Record"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <span className="text-[11px] font-bold text-slate-500">
              Showing {totalItems ? indexOfFirstItem + 1 : 0} to {Math.min(indexOfLastItem, totalItems)} of {totalItems} orders
            </span>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              pageSize={itemsPerPage}
              onPageSizeChange={(pageSize) => {
                setItemsPerPage(pageSize);
                setCurrentPage(1);
              }}
              label="orders"
            />
        </div>
      </div>

      {/* Invoice packing modal (Printable style overlay) */}
      {selectedOrderForInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            
            {/* Modal Actions Header */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4 print:hidden">
              <div>
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Tax Invoice & Packing Slip</span>
                <h3 className="text-sm font-black text-slate-900">Generate Dispatch slip</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={triggerPrint}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-xs"
                >
                  <Printer size={12} />
                  Print Invoice
                </button>
                <button
                  onClick={() => setSelectedOrderForInvoice(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 transition"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            {/* Invoice Print Container */}
            <div className="p-8 space-y-6 text-xs max-h-[75vh] overflow-y-auto print:overflow-visible print:max-h-none">
              
              {/* IT SAATHI Header */}
              <div className="flex justify-between items-start border-b border-slate-200 pb-5">
                <div>
                  <h2 className="text-lg font-black tracking-wide text-red-700">IT SAATHI</h2>
                  <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mt-0.5">Smart Tech, Trusted Service</p>
                  <div className="mt-2 space-y-0.5 text-slate-400 font-medium">
                    <div>CCTV, networking, adapters & wiring range</div>
                    <div>Phone: +91 80060 33345</div>
                    <div>Email: Support@itsaathi.com</div>
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-block rounded-md bg-slate-100 border px-2.5 py-1 text-[10px] font-black tracking-wider text-slate-700 uppercase">
                    Commercial Slip
                  </span>
                  <div className="mt-3 space-y-1 font-bold text-slate-700">
                    <div>Order Ref: <span className="font-black text-red-700">{selectedOrderForInvoice.orderId}</span></div>
                    <div className="text-slate-400 font-medium">Date: {new Date(selectedOrderForInvoice.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit', month: 'short', year: 'numeric'
                    })}</div>
                    <div className="text-slate-400 font-medium">Status: <span className="text-slate-800">{selectedOrderForInvoice.status}</span></div>
                  </div>
                </div>
              </div>

              {/* Customer Billing details */}
              <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 border">
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Billing / Shipping Consignee</h4>
                  <div className="font-black text-slate-800 text-sm">{selectedOrderForInvoice.customerName}</div>
                  <div className="mt-1 space-y-0.5 font-medium text-slate-500">
                    <div>Mobile: {selectedOrderForInvoice.customerPhone}</div>
                    {selectedOrderForInvoice.alternatePhone && <div>Alternate: {selectedOrderForInvoice.alternatePhone}</div>}
                    <div>Email: {selectedOrderForInvoice.customerEmail}</div>
                  </div>
                </div>
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Delivery Destination Address</h4>
                  <p className="text-slate-600 font-semibold leading-relaxed italic">
                    {[selectedOrderForInvoice.shippingAddress, selectedOrderForInvoice.nearestLandmark && `Landmark: ${selectedOrderForInvoice.nearestLandmark}`, selectedOrderForInvoice.shippingArea, selectedOrderForInvoice.shippingState, selectedOrderForInvoice.shippingPincode].filter(Boolean).join(', ')}
                  </p>
                </div>
              </div>

              {/* AiSensy WhatsApp order update */}
              <section className="space-y-3 rounded-xl border border-emerald-100 bg-emerald-50/30 p-4 print:hidden">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageSquare size={15} className="text-emerald-700" />
                    <h4 className="text-xs font-black text-slate-900">WhatsApp order update</h4>
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${selectedOrderForInvoice.whatsappOptIn ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                      {selectedOrderForInvoice.whatsappOptIn ? 'Customer opted in' : 'No customer opt-in'}
                    </span>
                  </div>
                  {selectedOrderForInvoice.whatsappLastSentAt && (
                    <span className="text-[9px] font-medium text-slate-400">Last queued {new Date(selectedOrderForInvoice.whatsappLastSentAt).toLocaleString('en-IN')}</span>
                  )}
                </div>

                {!aiSensyConfigured ? (
                  <p className="text-[11px] text-slate-500">Save the AiSensy API key and live campaign name in Integration Apps first.</p>
                ) : !selectedOrderForInvoice.whatsappOptIn ? (
                  <p className="text-[11px] text-slate-500">This customer did not opt in at checkout, so WhatsApp messaging is disabled for this order.</p>
                ) : (
                  <>
                    <p className="text-[10px] text-slate-500">Live campaign: <strong>{aiSensyCampaign}</strong>. Use the exact approved template parameters in order.</p>
                    <label className="block space-y-1">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Template parameters (comma-separated; leave blank for none)</span>
                      <input
                        value={aiSensyParams}
                        onChange={(event) => setAiSensyParams(event.target.value)}
                        placeholder="Example: order number, status"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold"
                      />
                    </label>
                    <button type="button" disabled={aiSensyBusy} onClick={sendAiSensyUpdate} className="rounded-lg bg-emerald-700 px-3 py-2 text-[10px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50">
                      {aiSensyBusy ? 'Queueing…' : 'Send WhatsApp template'}
                    </button>
                    <p className="text-[10px] text-slate-400">AiSensy’s accepted response means queued; check its campaign report for delivery status.</p>
                  </>
                )}
              </section>

              {/* Shipmozo booking controls */}
              <section className="space-y-3 rounded-xl border border-slate-200 p-4 print:hidden">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Truck size={15} className="text-red-600" />
                    <h4 className="text-xs font-black text-slate-900">Shipmozo shipment</h4>
                    {selectedOrderForInvoice.shipmozoStatus && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-slate-600">
                        {selectedOrderForInvoice.shipmozoStatus}
                      </span>
                    )}
                  </div>
                  {selectedOrderForInvoice.trackingNumber && (
                    <span className="font-mono text-[10px] font-bold text-emerald-700">AWB {selectedOrderForInvoice.trackingNumber}</span>
                  )}
                </div>

                {!shipmozoConnected ? (
                  <p className="text-[11px] text-slate-500">Connect Shipmozo from Integration Apps before booking a courier.</p>
                ) : (
                  <>
                    {!selectedOrderForInvoice.shipmozoReferenceId && (
                      <>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                          {[
                            ['city', 'Consignee city'], ['state', 'Consignee state'],
                            ['weight', 'Weight (g)'], ['length', 'Length (cm)'],
                            ['width', 'Width (cm)'], ['height', 'Height (cm)'],
                          ].map(([field, label]) => (
                            <label key={field} className="space-y-1">
                              <span className="block text-[9px] font-bold uppercase text-slate-400">{label}</span>
                              <input
                                required={field === 'city' || field === 'state'}
                                type={field === 'city' || field === 'state' ? 'text' : 'number'}
                                min={field === 'city' || field === 'state' ? undefined : '1'}
                                value={shipmozoPackage[field]}
                                onChange={(event) => setShipmozoPackage((current) => ({ ...current, [field]: field === 'city' || field === 'state' ? event.target.value : Number(event.target.value) }))}
                                className="w-full rounded-lg border border-slate-200 px-2 py-2 text-[11px] font-semibold"
                              />
                            </label>
                          ))}
                        </div>
                        <p className="text-[10px] text-slate-400">Delivery pincode and pickup warehouse come from the order and Integration Apps settings.</p>
                      </>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {!selectedOrderForInvoice.shipmozoReferenceId ? (
                        <button type="button" disabled={shipmozoBusy} onClick={pushOrderToShipmozo} className="rounded-lg bg-red-600 px-3 py-2 text-[10px] font-bold text-white disabled:opacity-50">
                          {shipmozoBusy ? 'Working…' : 'Push order to Shipmozo'}
                        </button>
                      ) : (
                        <>
                          {!selectedOrderForInvoice.trackingNumber && (
                            <button type="button" disabled={shipmozoBusy} onClick={() => runShipmozoAction('auto-assign')} className="rounded-lg bg-red-600 px-3 py-2 text-[10px] font-bold text-white disabled:opacity-50">Auto-assign courier</button>
                          )}
                          <button type="button" disabled={shipmozoBusy} onClick={() => runShipmozoAction('schedule-pickup')} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-700 disabled:opacity-50">Schedule pickup</button>
                          {selectedOrderForInvoice.trackingNumber && <>
                            <button type="button" disabled={shipmozoBusy} onClick={() => runShipmozoAction('track')} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-700 disabled:opacity-50">Sync tracking</button>
                            <button type="button" disabled={shipmozoBusy} onClick={() => runShipmozoAction('label')} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-700 disabled:opacity-50">Get label</button>
                          </>}
                        </>
                      )}
                    </div>
                  </>
                )}
              </section>

              {/* Order Items Lines Table */}
              <table className="w-full text-left border-collapse border-b border-slate-200">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100 font-bold uppercase text-[9px] text-slate-500 tracking-wider">
                    <th className="p-2.5">S.No</th>
                    <th className="p-2.5">Product Specification</th>
                    <th className="p-2.5 text-center">Unit Price</th>
                    <th className="p-2.5 text-center">Qty</th>
                    <th className="p-2.5 text-right">Net Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                  {selectedOrderForInvoice.items && selectedOrderForInvoice.items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="p-2.5 text-slate-400 font-mono">{idx + 1}</td>
                      <td className="p-2.5 font-black text-slate-900">{it.name}</td>
                      <td className="p-2.5 text-center font-mono">₹{it.price.toLocaleString('en-IN')}</td>
                      <td className="p-2.5 text-center">{it.qty}</td>
                      <td className="p-2.5 text-right font-mono">₹{(it.price * it.qty).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Summary totals */}
              <div className="flex justify-between items-start pt-2">
                <div className="max-w-xs font-semibold text-slate-400 leading-normal italic">
                  Thank you for business with IT SAATHI! All technical claims are subject to warranty stamps.
                </div>
                <div className="w-52 space-y-1.5 font-bold text-slate-500 text-right">
                  <div className="flex justify-between">
                    <span>Taxable Value:</span>
                    <span className="font-mono text-slate-800">₹{(selectedOrderForInvoice.totalAmount - 49).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST (Integrated/CGST):</span>
                    <span className="font-mono text-slate-800">₹49</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Order total before wallet:</span>
                    <span className="font-mono text-slate-800">₹{selectedOrderTotal.toLocaleString('en-IN')}</span>
                  </div>
                  {selectedOrderWalletUsed > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Wallet applied:</span>
                      <span className="font-mono">-₹{selectedOrderWalletUsed.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-dashed pt-1.5 text-slate-950 font-black text-sm">
                    <span>Grand Total / Amount Due:</span>
                    <span className="font-mono text-red-700">₹{selectedOrderPayable.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              {/* Logistics & Tracking Form */}
              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 print:hidden">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Logistics tracking / Docket No
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-800 focus:outline-none focus:border-red-500"
                      placeholder="e.g. Delhivery #DL192834"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Internal Operator Private Notes
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-800 focus:outline-none focus:border-red-500"
                    placeholder="e.g. Awaiting customer callback confirmation"
                    value={privateNote}
                    onChange={(e) => setPrivateNote(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-5 print:hidden">
                <button
                  type="button"
                  onClick={() => setSelectedOrderForInvoice(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-500 hover:bg-slate-50 transition"
                >
                  Close without saving
                </button>
                <button
                  type="button"
                  onClick={handleSaveInvoiceDetails}
                  className="rounded-xl bg-red-600 px-5 py-2 font-bold text-white shadow-xs hover:bg-red-700 transition"
                >
                  Save Invoice properties
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Order Import Modal */}
      {showImportModal && (
        <ImportModal
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
          type="orders"
          onImportSuccess={async (importedRows) => {
            try {
              const response = await apiFetch('/api/orders/import', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orders: importedRows }),
              });
              const payload = await response.json();
              if (!response.ok || !payload.success || !Array.isArray(payload.orders)) {
                throw new Error(payload.message || `Order import failed (${response.status})`);
              }

              const importedById = new Map(payload.orders.map(order => [order.orderId, order]));
              setOrders(prev => {
                const next = [...prev];
                importedById.forEach((order, orderId) => {
                  const index = next.findIndex(existing => existing.orderId === orderId);
                  if (index >= 0) next[index] = { ...next[index], ...order };
                  else next.push(order);
                });
                return next;
              });
              showToast(`${payload.orders.length} order(s) imported to the database.`);
            } catch (error) {
              showToast(error.message || 'Order import failed.', 'error');
            }
          }}
          sampleTemplate={[]}
          sampleColumns={orderExportColumns}
          sampleFileName="orders_sample_template.csv"
          showToast={showToast}
        />
      )}

      {/* Order Export Modal */}
      {showExportModal && (
        <ExportModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          type="orders"
          data={orders}
          filteredData={filteredOrders}
          columns={orderExportColumns}
          fileNamePrefix="IT_SAATHI_Orders"
          showToast={showToast}
        />
      )}

    </div>
  );
}
