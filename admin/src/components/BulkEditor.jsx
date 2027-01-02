import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Check, Layers, SlidersHorizontal, X } from 'lucide-react';
import { productFields, productPatch, productValue } from '../../../shared/bulkProduct.mjs';
import { applyPricePercentage, formatPriceAmount, getWholesalePrice } from '../../../shared/price.mjs';

const fields = {
  products: productFields,
  orders: [
    { key: 'status', label: 'Order status', choices: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'] },
    { key: 'privateNote', label: 'Private note', text: true },
    { key: 'trackingNumber', label: 'Tracking number', text: true },
  ],
  customers: [
    { key: 'status', label: 'Account status', choices: ['Active', 'Suspended', 'Pending Approval'] },
    { key: 'role', label: 'Customer role', choices: ['customer', 'retailer', 'wholesaler'] },
    { key: 'companyName', label: 'Company name', text: true },
    { key: 'forcePasswordChange', label: 'Password reset', choices: ['Required', 'Not required'] },
  ],
};
const hints = {
  bulkPricing: 'Add or replace the offer at this minimum quantity. Higher thresholds take priority. Other quantities keep their offers.',
  retailPercentage: 'Applied to the wholesale price. Add or subtract percentage points, or set a negative rate for a discount.',
  availability: 'Keeps current quantities and promotional badges. Restock zero-quantity products first.',
  price: 'Sets wholesale and purchase rates together, resets supplier margin to zero and recalculates retail prices.',
  category: 'Replaces all existing categories with the selected category.',
  trackingNumber: 'Use {id} for the order ID or {n} for a sequence when assigning unique tracking numbers.',
  forcePasswordChange: 'Controls whether the customer must change their password.',
};
const control = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-400';
const money = n => '₹' + formatPriceAmount(n);
function display(row, field) {
  const { key, unit } = field;
  if (key === 'availability' || key === 'badge') return productValue(row, key);
  if (key === 'bulkPricing') return productValue(row, key).map(t =>
    t.minQty + '+ - ' + (t.type === 'discount' ? t.value + '% off' : money(t.value) + ' back/unit')).join('\n') || 'No offers';
  if (key === 'category') return row.categories?.join(', ') || row.category || '—';
  if (key === 'price') return money(getWholesalePrice(row)) + ' · Retail ' + money(applyPricePercentage(getWholesalePrice(row), row.retailPercentage ?? 0));
  if (key === 'retailPercentage') return (row[key] ?? 0) + '% · ' + money(applyPricePercentage(getWholesalePrice(row), row[key] ?? 0));
  if (typeof row[key] === 'boolean') return field.choices[row[key] ? 0 : 1];
  if (row[key] == null || row[key] === '') return '—';
  return unit === '₹' ? money(row[key]) : String(row[key]) + (unit || '');
}

function preview(type, row, index, change, categories) {
  const { key, mode, value } = change;
  const id = type === 'products' ? row.id : row._id;
  const label = row.name || row.orderId || row.email || id;
  const item = { id, label, row };
  try {
    if (type === 'customers' && ['admin', 'manager'].includes(row.role)) throw new Error('Staff accounts cannot be edited here');
    if (value === '' && !['clear', 'remove'].includes(mode)) return item;
    let patch;
    if (type === 'products') {
      patch = productPatch(row, change);
      item.before = productValue(row, key);
      if (key === 'category') {
        item.before = [...item.before].sort();
        const name = categories.find(c => c.id === value)?.name;
        if (!name) throw new Error('Choose an available category');
        item.next = { ...row, category: name, categories: [name] };
      }
      item.changed = JSON.stringify(item.before) !== JSON.stringify(productValue({ ...row, ...patch }, key));
    } else {
      let next = value.trim();
      if (!next && mode !== 'clear') throw new Error('Enter a value');
      if (next === 'Pending Approval' && key === 'status') next = 'PendingApproval';
      if (key === 'trackingNumber') next = next.replaceAll('{id}', row.orderId || id).replaceAll('{n}', String(index + 1));
      if (key === 'forcePasswordChange') next = value === 'Required';
      if (mode === 'append') next = [row[key], next].filter(Boolean).join('\n');
      if (mode === 'clear') next = '';
      if (key === 'trackingNumber' && next.length > 128) throw new Error('Maximum 128 characters');
      patch = { [key]: next };
      item.changed = (row[key] ?? '') !== next;
    }
    return { ...item, patch, next: item.next || { ...row, ...patch } };
  } catch (error) { return { ...item, error: error.message }; }
}

export default function BulkEditor({ type, initialField, rows, categories = [], onSave, onClose, showToast }) {
  const dialog = useRef(null);
  const [key, setKey] = useState(initialField || fields[type][0].key);
  const [quantity, setQuantity] = useState('');
  const [mode, setMode] = useState('set');
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const [review, setReview] = useState(false);
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  const field = fields[type].find(f => f.key === key);
  const change = { key, value, mode, quantity };
  const items = rows.map((row, i) => preview(type, row, i, change, categories));
  const changed = items.filter(i => i.changed && !i.error);
  const invalid = items.filter(i => i.error);
  const duplicate = key === 'trackingNumber' && value && mode !== 'clear' &&
    new Set(items.map(i => i.patch?.trackingNumber)).size !== items.length;
  const modes = key === 'bulkPricing' ? [['discount', 'Discount %'], ['cashback', 'Cashback per unit'], ['remove', 'Remove offer']] : field.text ? [['set', 'Replace'], ...(key === 'privateNote' ? [['append', 'Append']] : []), ['clear', 'Clear']]
    : [['set', 'Set'], ['add', 'Add'], ['subtract', 'Subtract'], ...(field.unit === '₹' ? [['raise', 'Raise %'], ['reduce', 'Reduce %']] : [])];
  const disabled = !changed.length || invalid.length > 0 || duplicate || saving;
  const warning = duplicate ? 'Tracking numbers must be unique. Include {id} or {n}.' : invalid.length ? invalid[0].label + ' · ' + invalid[0].error : '';
  const submit = async () => {
    if (disabled) return;
    if (!review) return setReview(true);
    setSaving(true);
    setError('');
    setProgress(0);
    try {
      await onSave(changed, change, setProgress);
      showToast(changed.length + ' ' + type + ' updated successfully.', 'success');
      onClose();
    } catch (err) {
      if (key === 'trackingNumber' && value.includes('{n}')) setValue('');
      setError(err.message || 'Could not save. Please try again.');
      setReview(false);
    } finally { setSaving(false); }
  };

  return createPortal(
    <dialog ref={dialog} aria-label={'Bulk edit ' + type} onCancel={e => { e.preventDefault(); if (!saving) onClose(); }}
      className="m-auto w-[min(94vw,840px)] max-w-none rounded-3xl bg-white text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm">
      <div className="flex max-h-[90dvh] flex-col text-left">
        <header className="flex items-center gap-3 bg-slate-950 px-5 py-4 text-white">
          <span className="rounded-xl bg-indigo-500 p-2.5"><Layers size={21}/></span>
          <div className="flex-1"><h2 className="text-lg font-bold">Bulk edit {type}</h2>
            <p className="text-xs text-slate-300">{rows.length} selected · {changed.length} changes</p></div>
          <button disabled={saving} aria-label="Close" onClick={onClose} className="rounded-full bg-white/10 p-2"><X size={18}/></button>
        </header>
        <div className="overflow-y-auto p-4 sm:p-6">
          {!review && <fieldset disabled={saving}>
            <legend className="mb-3 flex items-center gap-2 text-sm font-bold"><SlidersHorizontal size={16}/> Choose a field</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {fields[type].map(f => <button key={f.key} aria-pressed={key === f.key}
                onClick={() => { setKey(f.key); setQuantity(''); setMode(f.key === 'bulkPricing' ? 'discount' : 'set'); setValue(''); setError(''); }}
                className={'flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-bold ' +
                  (key === f.key ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 hover:border-indigo-300')}>
                {f.label}{key === f.key && <Check size={14}/>}</button>)}
            </div>
            <div className="mt-4 rounded-2xl bg-slate-50 p-4">
              <div className="flex flex-wrap items-end gap-3">
                {!field.choices && <label className="min-w-32 flex-1 text-xs font-semibold">Operation
                  <select className={control} value={mode} onChange={e => { setMode(e.target.value); setValue(''); }}>
                    {modes.map(([id, title]) => <option key={id} value={id}>{title}</option>)}</select></label>}
                {key === 'bulkPricing' && <label className="min-w-32 flex-1 text-xs font-semibold">Minimum units
                  <input className={control} type="number" min="1" step="1" value={quantity} onChange={e => setQuantity(e.target.value)}/></label>}
                {!['clear', 'remove'].includes(mode) && <label className="min-w-40 flex-[2] text-xs font-semibold">
                  {key === 'bulkPricing' ? (mode === 'cashback' ? 'Cashback (INR)' : 'Discount %') : field.label}
                  {field.choices ? <select className={control} value={value} onChange={e => setValue(e.target.value)}>
                    <option value="">Choose an option</option>
                    {key === 'category' ? categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)
                      : field.choices.map(c => <option key={c}>{c}</option>)}</select>
                    : <input className={control} type={field.text ? 'text' : 'number'} step={field.integer ? 1 : '0.01'}
                      maxLength={key === 'companyName' ? 255 : 2000} placeholder={field.text ? 'Enter text' : 'Enter value'}
                      value={value} onChange={e => setValue(e.target.value)}/>}</label>}
              </div>
              {hints[key] && <p className="mt-2 text-xs text-slate-600">{hints[key]}</p>}
            </div>
          </fieldset>}
          <div className="my-3 flex items-center justify-between gap-2 text-sm font-bold">
            <span>{review ? 'Confirm changes' : 'Live preview'} · {field.label}</span>
            <span className="text-xs text-indigo-700">{changed.length} of {rows.length} changing</span>
          </div>
          <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-indigo-500 transition-all" style={{ width: (100 * changed.length / (rows.length || 1)) + '%' }}/></div>
          <div className="max-h-[34vh] overflow-auto rounded-xl border border-slate-200">
            <table className="w-full table-fixed text-left text-xs">
              <thead className="sticky top-0 bg-slate-100 text-slate-600"><tr>{['Record', 'Current', 'New value'].map(t => <th key={t} className="p-3">{t}</th>)}</tr></thead>
              <tbody>{items.map(i => <tr key={i.id} className="border-t border-slate-100 [overflow-wrap:anywhere]">
                <td className="p-3 font-bold">{i.label}<div className="text-[10px] font-normal text-slate-500">{i.row.sku || i.row.email || i.row.customerName}</div></td>
                <td className="whitespace-pre-wrap p-3 text-slate-500">{display(i.row, field)}</td>
                <td className={'whitespace-pre-wrap p-3 font-bold ' + (i.error ? 'text-red-600' : i.changed ? 'text-emerald-700' : 'text-slate-400')}>
                  {i.error || (i.changed ? display(i.next, field) : 'Unchanged')}</td>
              </tr>)}</tbody>
            </table>
          </div>
          {review && key === 'status' && value === 'Delivered' && <p className="mt-3 text-sm text-amber-800">Delivery may credit customer cashback.</p>}
        </div>
        {(error || warning) && <p role="alert" className="max-h-24 overflow-auto bg-red-50 px-5 py-2 text-xs text-red-700">{error || warning}</p>}
        <footer className="flex items-center justify-end gap-3 border-t border-slate-100 p-4 text-sm font-bold">
          <button disabled={saving} onClick={() => review ? setReview(false) : onClose()} className="px-3 py-2">{review ? 'Back' : 'Cancel'}</button>
          <button disabled={disabled} onClick={submit} className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-white hover:bg-indigo-700 disabled:opacity-40">
            {saving ? 'Saving… ' + (progress || '') : review ? 'Save ' + changed.length + ' changes' : 'Review changes'}<ArrowRight size={16}/>
          </button>
        </footer>
      </div>
    </dialog>, document.body
  );
}
