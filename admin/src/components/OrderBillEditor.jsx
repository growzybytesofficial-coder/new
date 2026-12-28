import React, { useEffect, useRef, useState } from 'react'
import { Upload, X } from 'lucide-react'
import { apiFetch } from '../utils/api.js'
import { downloadOrderBill } from '../../../shared/downloadOrderBill.mjs'

export default function OrderBillEditor({ order, onClose, onSaved }) {
  const dialog = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const path = '/api/orders/' + encodeURIComponent(order._id)
  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])

  async function submit(e) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const file = data.get('bill')
    if (file.size > 5242880) return setError('Select a file up to 5 MB.')
    if (!file.size && !order.billName) return setError('Please select a bill file.')
    if (!file.size) data.delete('bill')
    data.set('email', order.customerEmail)
    setBusy(true)
    setError('')
    try {
      const res = await apiFetch(path + '/bill', { method: 'PUT', body: data })
      const result = await res.json()
      if (!res.ok || !result.success) throw new Error(result.message || 'Could not save bill.')
      onSaved(result.bill)
    } catch (err) {
      setError(err.message)
    } finally { setBusy(false) }
  }

  return (
    <dialog ref={dialog} aria-labelledby="bill-heading" onCancel={e => busy ? e.preventDefault() : onClose()}
      className="fixed inset-0 m-auto w-[92vw] max-w-md rounded-2xl bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-900/50">
      <form onSubmit={submit} className="space-y-4 text-sm">
        <div className="flex items-center justify-between">
          <h2 id="bill-heading" className="text-lg font-bold">{order.billName ? 'Edit Bill' : 'Upload Bill'}</h2>
          <button type="button" disabled={busy} onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="rounded-xl bg-slate-50 p-3 break-words">
          <strong>{order.orderId} · {order.customerName}</strong>
          <p>Visible in the Bill tab for {order.customerEmail}</p>
        </div>
        <label className="block font-semibold">Bill name
          <input name="name" required maxLength={120} defaultValue={order.billName || 'Bill ' + order.orderId}
            className="mt-2 block w-full rounded-lg border p-3" />
        </label>
        {order.billName && <button type="button" className="font-bold text-red-700 underline"
          onClick={async () => {
            try { await downloadOrderBill(await apiFetch(path + '/admin-bill'), order) }
            catch (err) { setError(err.message) }
          }}>Download current bill</button>}
        <label className="block font-semibold">{order.billName ? 'Replace file (optional)' : 'Bill file'}
          <input type="file" name="bill" accept=".pdf,.jpg,.jpeg,.png" required={!order.billName}
            className="my-2 block w-full rounded-xl border p-3 text-xs file:mr-2 file:font-bold" />
          <span className="text-xs text-slate-500">PDF, JPG or PNG up to 5 MB</span>
        </label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-700 p-3 font-bold text-white disabled:opacity-60">
          <Upload size={16} /> {busy ? 'Saving...' : 'Save Bill'}
        </button>
      </form>
    </dialog>
  )
}
