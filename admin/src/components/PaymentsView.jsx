import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, CheckCircle2, Clock3, CreditCard, RefreshCw, ShieldAlert, XCircle } from 'lucide-react';
import { apiFetch } from '../utils/api.js';

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('en-IN');
};

const formatAmount = (value, currency = 'INR') => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency,
  maximumFractionDigits: 2,
}).format(Number(value) || 0);

const statusClass = (status) => {
  if (status === 'captured') return 'bg-emerald-50 text-emerald-700';
  if (status === 'authorized' || status === 'created') return 'bg-amber-50 text-amber-700';
  if (status === 'failed') return 'bg-red-50 text-red-700';
  return 'bg-slate-100 text-slate-600';
};

export default function PaymentsView({ showToast, canManageGateway = false }) {
  const [settings, setSettings] = useState(null);
  const [payments, setPayments] = useState([]);
  const [events, setEvents] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState('');

  const loadActivity = useCallback(async () => {
    try {
      const response = await apiFetch('/api/payments/activity');
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || `Payment activity request failed (${response.status}).`);
      }
      setSettings(payload.settings);
      setPayments(Array.isArray(payload.payments) ? payload.payments : []);
      setEvents(Array.isArray(payload.events) ? payload.events : []);
      setError('');
    } catch (loadError) {
      setError(loadError.message || 'Payment activity could not be loaded.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActivity();
    const timer = window.setInterval(loadActivity, 30000);
    return () => window.clearInterval(timer);
  }, [loadActivity]);

  const filteredPayments = useMemo(() => (
    statusFilter === 'all'
      ? payments
      : payments.filter((payment) => payment.status === statusFilter)
  ), [payments, statusFilter]);
  const capturedTotal = payments
    .filter((payment) => payment.status === 'captured')
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const pendingCount = payments.filter((payment) => ['created', 'authorized'].includes(payment.status)).length;
  const failedCount = payments.filter((payment) => payment.status === 'failed').length;

  const toggleGateway = async () => {
    if (!settings) return;
    setIsUpdating(true);
    try {
      const response = await apiFetch('/api/payments/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !settings.enabled }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || 'Razorpay settings could not be updated.');
      }
      setSettings(payload.settings);
      showToast?.(payload.settings.enabled ? 'Razorpay payments enabled.' : 'Razorpay payments disabled.', 'success');
    } catch (updateError) {
      setError(updateError.message || 'Razorpay settings could not be updated.');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-red-600">Payments</p>
          <h1 className="mt-1 text-2xl font-black text-slate-900">Razorpay activity</h1>
          <p className="mt-1 text-sm text-slate-500">Gateway status, payment verification and recent provider events.</p>
        </div>
        <button
          type="button"
          onClick={loadActivity}
          disabled={isLoading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          Refresh activity
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500"><span className="text-xs font-bold">Gateway</span><CreditCard size={17} /></div>
          <p className={`mt-3 text-lg font-black ${settings?.enabled ? 'text-emerald-700' : 'text-slate-700'}`}>
            {settings?.enabled ? 'Active' : 'Inactive'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {settings?.configured ? `${settings.mode} mode` : 'Server keys not configured'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500"><span className="text-xs font-bold">Captured total</span><CheckCircle2 size={17} /></div>
          <p className="mt-3 text-lg font-black text-slate-900">{formatAmount(capturedTotal)}</p>
          <p className="mt-1 text-[11px] text-slate-500">From the latest {payments.length} recorded payments</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500"><span className="text-xs font-bold">Needs attention</span><Clock3 size={17} /></div>
          <p className="mt-3 text-lg font-black text-amber-700">{pendingCount}</p>
          <p className="mt-1 text-[11px] text-slate-500">Created or authorized, not captured yet</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500"><span className="text-xs font-bold">Failed</span><XCircle size={17} /></div>
          <p className="mt-3 text-lg font-black text-red-700">{failedCount}</p>
          <p className="mt-1 text-[11px] text-slate-500">Recorded failed attempts</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-red-50 p-2.5 text-red-600"><ShieldAlert size={18} /></div>
            <div>
              <h2 className="text-sm font-black text-slate-900">Gateway controls</h2>
              <p className="mt-1 text-xs text-slate-500">
                Keys stay on the server. Use environment secrets to update credentials; changes take effect after restart.
              </p>
              <p className="mt-2 text-[11px] text-slate-500">
                Public key: {settings?.keyId || 'Not configured'} · Webhook secret: {settings?.webhookConfigured ? 'Configured' : 'Not configured'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleGateway}
            disabled={!canManageGateway || isUpdating || !settings?.configured}
            title={!canManageGateway ? 'Store settings permission is required to change the payment gateway.' : undefined}
            className={`rounded-xl px-4 py-2.5 text-xs font-black text-white disabled:cursor-not-allowed disabled:opacity-50 ${
              settings?.enabled ? 'bg-slate-800 hover:bg-slate-900' : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {isUpdating ? 'Updating…' : settings?.enabled ? 'Disable online payments' : 'Enable online payments'}
          </button>
        </div>
        {!settings?.configured && (
          <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-800">
            Configure RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET in the backend environment. Never add secret keys to the storefront or admin panel.
          </p>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-black text-slate-900">Payment attempts</h2>
            <p className="mt-1 text-xs text-slate-500">Status is updated by verified checkout responses and signed Razorpay webhooks.</p>
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            aria-label="Filter payments by status"
          >
            <option value="all">All statuses</option>
            <option value="created">Created</option>
            <option value="authorized">Authorized</option>
            <option value="captured">Captured</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3 font-black">Customer / Order</th>
                <th className="px-5 py-3 font-black">Amount</th>
                <th className="px-5 py-3 font-black">Status</th>
                <th className="px-5 py-3 font-black">Payment ID</th>
                <th className="px-5 py-3 font-black">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.map((payment) => (
                <tr key={payment.id} className="text-slate-700">
                  <td className="px-5 py-3">
                    <p className="font-bold text-slate-900">{payment.customerName}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">{payment.customerEmail}</p>
                    <p className="mt-1 font-mono text-[10px] text-slate-500">{payment.orderId || payment.razorpayOrderId}</p>
                  </td>
                  <td className="px-5 py-3 font-black">{formatAmount(payment.amount, payment.currency)}</td>
                  <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${statusClass(payment.status)}`}>{payment.status}</span></td>
                  <td className="px-5 py-3 font-mono text-[10px]">{payment.razorpayPaymentId || '—'}</td>
                  <td className="px-5 py-3 text-[10px]">{formatDate(payment.updatedAt || payment.createdAt)}</td>
                </tr>
              ))}
              {!isLoading && filteredPayments.length === 0 && (
                <tr><td colSpan="5" className="px-5 py-10 text-center text-sm text-slate-500">No payment attempts match this filter.</td></tr>
              )}
              {isLoading && filteredPayments.length === 0 && (
                <tr><td colSpan="5" className="px-5 py-10 text-center text-sm text-slate-500">Loading payment activity…</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
          <Activity size={16} className="text-red-600" />
          <h2 className="text-sm font-black text-slate-900">Recent payment activity</h2>
          <span className="text-[10px] font-bold text-slate-400">Last {Math.min(events.length, 200)} events</span>
        </div>
        <div className="divide-y divide-slate-100">
          {events.slice(0, 20).map((event) => (
            <div key={event.id} className="flex flex-wrap items-start justify-between gap-2 px-5 py-3">
              <div>
                <p className="text-xs font-bold text-slate-800">{event.eventType}</p>
                <p className="mt-1 text-[10px] text-slate-500">
                  {event.source}{event.details?.orderId ? ` · Order ${event.details.orderId}` : ''}
                  {event.details?.paymentId ? ` · ${event.details.paymentId}` : ''}
                  {event.details?.description ? ` · ${event.details.description}` : ''}
                </p>
              </div>
              <time className="text-[10px] text-slate-400">{formatDate(event.createdAt)}</time>
            </div>
          ))}
          {!isLoading && events.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No payment events recorded yet.</p>
          )}
        </div>
      </div>
    </section>
  );
}
