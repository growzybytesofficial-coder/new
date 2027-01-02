import React, { useState } from 'react'
import { apiFetch } from '../utils/api.js'

export default function OrderPdfButton({ order }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function open(print) {
    setBusy(true)
    setMessage('')
    try {
      const id = order._id || order.id || order.orderId
      const token = localStorage.getItem('user_token')
      const response = await apiFetch('/api/invoices/order/' + encodeURIComponent(id), {
        method: 'POST', headers: { Authorization: 'Bearer ' + token }, cache: 'no-store'
      })
      if (!response.ok) throw new Error()
      const data = await response.json()
      const { renderOrderPdf } = await import('../utils/renderOrderPdf.jsx')
      const result = await renderOrderPdf(data, print)
      if (result?.updateRequired) setMessage('Update the app or download in Chrome.')
      if (result?.saved) setMessage('PDF saved.')
      if (result?.saved === false) setMessage('Save cancelled.')
    } catch {
      setMessage('Could not prepare the order PDF. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return <div className="flex flex-wrap items-center gap-2 py-2 text-xs font-bold">
    <button type="button" disabled={busy} onClick={() => open(false)}
      className="rounded-xl bg-red-700 px-4 py-3 text-white disabled:opacity-60">
      {busy ? 'Preparing PDF...' : 'Download order PDF'}
    </button>
    <button type="button" disabled={busy} onClick={() => open(true)}
      className="rounded-xl border border-slate-300 px-4 py-3 text-slate-800">Print</button>
    {message && <span role="status" className="w-full text-slate-700">{message}</span>}
  </div>
}
