import { apiFetch } from '../utils/api.js'
import useLiveRecords from '../hooks/useLiveRecords.js'
﻿import React, { useMemo, useState } from 'react'
import { Award, ChevronDown, ChevronUp } from 'lucide-react'
import { levels, rankCustomers, threeMonthsAgo } from '../utils/customerRankings.js'

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 })
const money = value => currency.format(value)
const dates = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
const date = value => Number.isFinite(new Date(value).getTime()) ? dates.format(new Date(value)) : 'Unavailable'

export default function CustomerRankings({ session, canMessage }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const [open, setOpen] = useState(null)
  const [records, , loading, error, refresh] = useLiveRecords('/api/orders/customer-rankings', 'records', true, session)
  const { rows, now, orders, linked, statuses } = useMemo(() => {
    const now = new Date(Number(records[0]?.asOf || Date.now()))
    const customers = []
    const orders = []
    const statuses = new Map()
    for (const record of records) {
      const createdAt = record.createdAt == null ? null : Number(record.createdAt)
      if (record.kind === 'customer') customers.push({ ...record, createdAt })
      else {
        orders.push({ ...record, createdAt, customerEmail: record.email, customerPhone: record.phone, customerName: record.name })
        statuses.set(record.status, (statuses.get(record.status) || 0) + 1)
      }
    }
    const rows = rankCustomers(customers, orders, now)
    const linked = rows.reduce((sum, row) => sum + (row.customer.guest ? 0 : row.history.length), 0)
    return { rows, now, orders, linked, statuses }
  }, [records])
  const term = search.trim().toLowerCase()
  const visible = rows.filter(({customer: c, level, history}) =>
    (!filter || filter === level.name || (filter === 'buyers' && history.length) || (filter === 'guest' && c.guest)) &&
    [c.name,c.email,c.companyName,c.phone, ...history.map(item => item.order.orderId)].some(value => String(value || '').toLowerCase().includes(term)))

  return (
    <section className="min-w-0 space-y-5 text-slate-900">
      <header>
        <h1 className="text-2xl font-black">Customer Rankings</h1>
        <p className="mt-1 text-sm text-slate-600">Three-month order value includes Pending, Processing, Shipped and Delivered orders. Ranks are provisional until delivery. Cancelled orders are excluded.</p>
        <p className="mt-1 text-xs font-semibold text-slate-500">{date(threeMonthsAgo(now))} to {date(now)} (IST)</p>
        <button onClick={refresh} disabled={loading} className="mt-2 text-sm font-bold text-red-700">{loading ? 'Updating...' : 'Refresh now'}</button>
      </header>
      {error ? <p role="alert" className="text-red-700">Unable to refresh rankings. {error}</p> :
        loading && !rows.length ? <p role="status">Loading customers and orders...</p> : <>
        <div className="rounded-2xl border bg-white p-4 text-sm">
          <div className="flex flex-wrap items-center gap-4">
            <button className="font-black text-red-700" onClick={() => { setSearch(''); setFilter('buyers') }}>{orders.length} total orders</button>
            <span>{linked} linked to accounts</span>
            <button className="font-bold underline" onClick={() => { setSearch(''); setFilter('guest') }}>{orders.length - linked} unlinked</button>
            <span className="text-xs text-slate-500">Auto-refresh every 15 seconds</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-4 text-slate-600">{Array.from(statuses, ([status, count]) => <span key={status}>{status} ({count})</span>)}</div>
          {orders.length > linked && <p className="mt-2 text-xs text-slate-500">Unlinked orders appear as separate buyers. Their ranks are estimates.</p>}
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {levels.map(level => (
            <button key={level.name} aria-pressed={filter === level.name}
              onClick={() => setFilter(filter === level.name ? '' : level.name)}
              className={'rounded-2xl border p-4 text-left aria-pressed:ring-2 aria-pressed:ring-slate-700 ' + level.style}>
              <span className="flex items-center gap-2 font-bold"><Award size={18}/>{level.name}</span>
              <span className="my-2 block text-xl font-black">{money(level.minimum)}+</span>
              <span className="text-xs">{rows.filter(row => row.level.name === level.name).length} buyers</span>
            </button>
          ))}
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center gap-3 p-4">
            <input type="search" aria-label="Search customers" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search customer, company, phone, email or order ID" className="min-w-0 flex-1 basis-64 rounded-xl border p-3 text-sm" />
            <select aria-label="Filter by rank" value={filter} onChange={e => setFilter(e.target.value)} className="rounded-xl border p-3 text-sm">
              <option value="">All ranks</option>
              {levels.map(l => <option key={l.name}>{l.name}</option>)}
              <option value="buyers">With orders</option><option value="guest">Unlinked buyers</option>
              <option>Unranked</option>
            </select>
            <span className="text-xs text-slate-500">{visible.length} records</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-600"><tr>
                {['Customer','Company','Joined','All orders','Lifetime delivered','Last 3 months','Rank'].map(h =>
                  <th key={h} className="whitespace-nowrap px-4 py-3">{h}</th>)}
              </tr></thead>
              <tbody>
                {visible.map(({customer: c, history, recent, lifetime, level, next, provisional}) => {
                  const expanded = open === c._id
                  return <React.Fragment key={c._id}>
                    <tr className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="p-4"><strong>{c.name}</strong><div className="text-xs text-slate-500">{c.email}</div><div className="text-xs">{c.phone}</div></td>
                      <td className="p-4">{c.companyName || '—'}</td>
                      <td className="whitespace-nowrap p-4">{c.guest ? 'Unlinked' : date(c.createdAt)}</td>
                      <td className="p-4"><button aria-expanded={expanded} onClick={() => setOpen(expanded ? null : c._id)}
                        className="flex items-center gap-1 whitespace-nowrap font-bold text-red-700">
                        {history.length} {history.length === 1 ? 'order' : 'orders'}
                        {expanded ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}
                      </button></td>
                      <td className="p-4">{money(lifetime)}</td>
                      <td className="p-4 font-bold">{money(recent)}</td>
                      <td className="p-4"><span className={'rounded-full border px-3 py-1 text-xs font-bold '+level.style}>{level.name}</span>
                        {provisional && <div className="mt-2 text-xs font-semibold text-amber-700">Provisional</div>}
                        {next && <div className="mt-2 whitespace-nowrap text-xs text-slate-500">{money(next.minimum-recent)} to {next.name}</div>}</td>
                    </tr>
                    {expanded && <tr><td colSpan={7} className="bg-slate-50 p-5">
                      {canMessage && !c.guest && <MessageEditor customer={c} refresh={refresh} />}
                      <h2 className="mb-2 font-bold">Order history · {c.name}</h2>
                      {!history.length ? <p>No orders yet.</p> :
                        <ul className="max-h-80 overflow-y-auto divide-y rounded-xl border bg-white text-xs">
                          {history.map(({order, counted, match, reason}) => <li key={order._id} className="grid grid-cols-5 gap-3 p-3">
                            <strong>{order.orderId}<small className="block">{match}</small></strong><span>{date(order.createdAt)}</span><span>{order.status}</span>
                            <span>{money(order.totalAmount)}</span><span className={counted ? 'text-emerald-700' : 'text-slate-500'}>{counted ? 'Counts toward rank' : reason}</span>
                          </li>)}
                        </ul>}
                    </td></tr>}
                  </React.Fragment>
                })}
              </tbody>
            </table>
          </div>
          {!visible.length && <p className="p-6 text-center text-slate-500">No matching customers.</p>}
        </div>
      </>}
    </section>
  )
}

function MessageEditor({ customer, refresh }) {
  const [text, setText] = useState(customer.profileMessage || '')
  const [status, setStatus] = useState('')
  async function save(event) {
    event.preventDefault()
    setStatus('Saving...')
    try {
      const response = await apiFetch('/api/orders/customer-message/' + encodeURIComponent(customer._id), {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({message: text})
      })
      if (!response.ok || !(await response.json()).success) throw new Error()
      setStatus(text.trim() ? 'Published to profile' : 'Message removed')
      refresh()
    } catch { setStatus('Unable to save. Please retry.') }
  }
  return <form onSubmit={save} className="mb-5 max-w-xl space-y-2">
    <label className="block font-bold">Message visible on this customer's profile
      <textarea maxLength={500} value={text} onChange={e=>{setText(e.target.value);setStatus('')}}
        placeholder="Share a personal update or offer" className="mt-2 block w-full rounded-xl border bg-white p-3 font-normal" />
    </label>
    <button disabled={status==='Saving...' || (!customer.profileMessage && !text.trim())} className="rounded-lg bg-slate-900 px-4 py-2 text-white disabled:opacity-50">{text.trim() ? 'Publish message' : 'Remove message'}</button>
    <span role="status" className="ml-3 text-xs">{status}</span>
  </form>
}
