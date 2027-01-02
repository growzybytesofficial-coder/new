import { PROCESSING_FEE } from '../../../shared/orderPolicy.mjs'
import { billingText } from '../../../shared/billing.mjs'
import { billLines, storeGstRate, orderTaxRows, resolveIndianStateCode, getIndianStateName } from '../../../shared/invoiceTax.mjs'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { formatPriceAmount } from '../../../shared/price.mjs'

const money = value => '₹' + formatPriceAmount(value)

export default function BillButton({ order, items, wallet, total, rate, shippingState, settings }) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [result, setResult] = useState(null)
  const [retryUrl, setRetryUrl] = useState('')
  const billKey = JSON.stringify([order?.orderId, wallet, total, rate, shippingState, settings?.storeGstin,
    items?.map(({ sku, name, qty, price, couponDiscount, gstAmount }) => [sku, name, qty, price, couponDiscount, gstAmount])])
  useEffect(() => {
    setResult(null)
    setFailed(false)
  }, [billKey])
  useEffect(() => {
    if (!result?.blob) return
    const url = URL.createObjectURL(result.blob)
    setRetryUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [result])
  const rows = order ? billLines(order) : items
  if (!rows?.length) return null
  const sum = key => rows.reduce((n, row) => n + Number(row[key] || 0), 0)
  const amount = order?.totalAmount ?? total
  const credit = order?.walletUsed ?? wallet ?? 0
  const gstRate = storeGstRate(order?.gstRate ?? rate)
  const state = order?.shippingState || shippingState
  const supply = getIndianStateName(resolveIndianStateCode(state)) || 'State pending'
  const taxes = orderTaxRows(rows, gstRate, state, settings)
  const fee = order ? Number(order.processingFee) || 0 : PROCESSING_FEE
  const summary = [
    ['Gross', sum('grossAmount')],
    ['Quantity discount', Math.round((sum('lineTotal') + sum('instantCashback') - sum('grossAmount')) * 100) / 100 || 0],
    ['Instant cashback', -sum('instantCashback') || 0],
    ['Subtotal', sum('lineTotal')],
    ['Coupon', -sum('couponDiscount') || 0],
    ['Taxable Amt', sum('taxableAmount')],
    ...taxes.map(row => ['+ ' + row.label, row.amount]),
    ...(fee > 0 ? [['Plateform Fess', fee]] : []),
    ['Total incl. GST', amount],
    ['Wallet', -credit || 0],
    ['Final amount', order?.payableAmount ?? amount - credit],
  ].filter(([label, value]) => {
    if (['Quantity discount', 'Coupon', 'Instant cashback', 'Wallet'].includes(label)) return value !== 0
    if (label === 'Gross') return sum('grossAmount') !== sum('lineTotal')
    if (label === 'Total incl. GST') return credit > 0
    return true
  })
  async function download() {
    setBusy(true)
    setFailed(false)
    setResult(null)
    try {
      const { downloadBill } = await import('../utils/downloadBill')
      setResult(await downloadBill({ order, rows, summary, gstRate, supply, settings }))
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  return <>
    <div className="my-3 flex flex-wrap items-center gap-2 text-sm font-bold">
      <button type="button" disabled={busy} onClick={download}
        className="rounded-xl bg-red-600 px-4 py-3 text-white hover:bg-red-700 disabled:opacity-60">
        {busy ? 'Preparing PDF...' : order ? 'Download order PDF' : 'Download estimate PDF'}
      </button>
      <button type="button" className="rounded-xl border border-slate-300 px-4 py-3 text-slate-800" onClick={() => window.print()}>
        Print
      </button>
      {result?.saved && <p role="status" className="w-full break-all text-emerald-700">{result.location ? 'Saved to ' + result.location : 'PDF saved.'}</p>}
      {result?.saved === false && <p role="status">Save cancelled. Tap Download to retry.</p>}
      {result?.blob && retryUrl && <p role="status" className="w-full text-slate-700">PDF ready. <a className="text-red-700 underline" href={retryUrl} download={result.name}>Download again</a></p>}
      {result?.updateRequired && <p role="alert">Update the IT Saathi app to save PDFs. Open itsaathi.in in Chrome to get the latest APK.</p>}
      {failed && <p role="alert" className="text-red-700">Could not save PDF. Please try again.</p>}
    </div>
    {createPortal(<section id="cart-bill">
      <style>{`
        #cart-bill {display:none}
        @media print {
          body > :not(#cart-bill) {display:none!important}
          #cart-bill {display:block;color:black;font:12px Arial}
          #cart-bill h1 {font-size:20px;margin-bottom:12px}
          #cart-bill table {width:100%;margin:18px 0}
          #cart-bill tr {break-inside:avoid}
          #cart-bill td,#cart-bill th {padding:7px 3px;text-align:right;border-bottom:1px solid #bbb}
          #cart-bill :is(td,th):first-child {text-align:left;overflow-wrap:anywhere;max-width:160px}
          #cart-bill p {text-align:right;margin:6px 0}
        }
      `}</style>
      <h1>IT SAATHI · {order ? 'Order ' + order.orderId : 'Cart estimate'}</h1>
      <div>Place of supply: {supply} · Prices include GST</div>
      {new Date(order?.createdAt || Date.now()).toLocaleDateString('en-IN')}
      {order?.billingAddress && <div>Bill to: {billingText(order.billingAddress)}</div>}
      {order && <div>{order.customerName} · {order.customerPhone}<br/>{[order.shippingAddress, order.shippingArea, order.shippingState, order.shippingPincode].filter(Boolean).join(', ')}</div>}
      <table>
        <thead><tr>{['Product / SKU','Qty','Rate','Cashback','Net rate','Subtotal','Coupon','GST %','Incl. GST Amt','Total'].map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((row, i) => <tr key={i}>
          <td>{row.name}<br/>{row.sku}</td><td>{row.qty}</td>
          <td>{money(row.originalPrice ?? row.basePrice)}</td><td>{money(row.instantCashback)}</td>
          <td>{money(row.price)}</td><td>{money(row.lineTotal)}</td><td>{money(row.couponDiscount)}</td>
          <td>{gstRate == null ? '—' : gstRate + '%'}</td><td>{row.gstAmount == null ? '—' : money(row.gstAmount)}</td><td>{money(row.totalWithTax)}</td>
        </tr>)}</tbody>
      </table>
      {summary.map(([label, value]) => <p key={label}>{label} {money(value)}</p>)}
    </section>, document.body)}
  </>
}
