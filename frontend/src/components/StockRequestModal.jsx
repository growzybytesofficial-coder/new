import { useEffect, useState } from 'react';
import { BellRing, CheckCircle2, LoaderCircle, X } from 'lucide-react';
import { apiFetch } from '../utils/api';

const getSavedCustomer = () => {
  try {
    const savedUser = JSON.parse(localStorage.getItem('user') || 'null');
    return {
      name: savedUser?.name || '',
      email: savedUser?.email || '',
      phone: savedUser?.phone || '',
    };
  } catch {
    return { name: '', email: '', phone: '' };
  }
};

export default function StockRequestModal({ product, isOpen, onClose, initialQuantity = 1 }) {
  const [form, setForm] = useState(() => ({ ...getSavedCustomer(), quantity: 1, notes: '' }));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm({
      ...getSavedCustomer(),
      quantity: Math.min(100000, Math.max(1, Number(initialQuantity) || 1)),
      notes: '',
    });
    setError('');
    setIsSubmitted(false);
  }, [initialQuantity, isOpen, product]);

  if (!isOpen || !product) return null;

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const submitRequest = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const response = await apiFetch('/api/stock-requirements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          name: form.name,
          email: form.email,
          phone: form.phone,
          quantity: Number(form.quantity),
          notes: form.notes,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || `Request failed (${response.status}).`);
      }
      setIsSubmitted(true);
    } catch (requestError) {
      setError(requestError.message || 'Could not send your request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stock-request-title"
        className="relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          aria-label="Close restock request"
        >
          <X size={20} />
        </button>

        <div className="border-b border-slate-100 bg-slate-50 p-5 pr-14 sm:p-6 sm:pr-14">
          <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            {isSubmitted ? <CheckCircle2 size={22} /> : <BellRing size={22} />}
          </div>
          <h2 id="stock-request-title" className="text-xl font-black text-slate-900">
            {isSubmitted ? 'Request received' : 'Get notified when available'}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-500">
            {isSubmitted
              ? "We've saved your product requirement. Our team will contact you about availability."
              : `Tell us how to reach you for ${product.name}.`}
          </p>
        </div>

        {isSubmitted ? (
          <div className="p-6">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-800">
              <p className="font-bold">{product.name}</p>
              <p className="mt-1">Requested quantity: {form.quantity}</p>
            </div>
            <button type="button" onClick={onClose} className="btn-primary mt-5 w-full justify-center py-3">
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submitRequest} className="space-y-4 p-4 sm:p-6">
            <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3">
              <p className="text-sm font-bold text-slate-900">{product.name}</p>
              <p className="mt-1 text-xs text-slate-500">SKU: {product.sku || 'N/A'}</p>
            </div>

            <div className="grid gap-4 min-[480px]:grid-cols-2">
              <label className="block text-xs font-bold text-slate-700">
                Your name
                <input
                  required
                  maxLength={255}
                  name="name"
                  value={form.name}
                  onChange={updateField}
                  autoComplete="name"
                  className="mt-1.5 w-full min-w-0 rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
                />
              </label>
              <label className="block text-xs font-bold text-slate-700">
                Phone number
                <input
                  required
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={updateField}
                  autoComplete="tel"
                  pattern="[+0-9()\\-\\s]{7,32}"
                  title="Enter a valid phone number."
                  className="mt-1.5 w-full min-w-0 rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
                />
              </label>
            </div>

            <label className="block text-xs font-bold text-slate-700">
              Email address
              <input
                required
                type="email"
                maxLength={254}
                name="email"
                value={form.email}
                onChange={updateField}
                autoComplete="email"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
              />
            </label>

            <div className="grid gap-4 min-[480px]:grid-cols-2">
              <label className="block text-xs font-bold text-slate-700">
                Required quantity
                <input
                  required
                  type="number"
                  min="1"
                  max="100000"
                  step="1"
                  name="quantity"
                  value={form.quantity}
                  onChange={updateField}
                  className="mt-1.5 w-full min-w-0 rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
                />
              </label>
              <label className="block text-xs font-bold text-slate-700">
                Extra requirement (optional)
                <input
                  maxLength={2000}
                  name="notes"
                  value={form.notes}
                  onChange={updateField}
                  placeholder="Colour, model, or other details"
                  className="mt-1.5 w-full min-w-0 rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
                />
              </label>
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary w-full justify-center gap-2 py-3 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && <LoaderCircle size={16} className="animate-spin" />}
              {isSubmitting ? 'Sending request…' : 'Notify me when available'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
