import React from 'react'
import { Award, ArrowRight, FileText, Package, Truck, MessageCircle, CheckCircle2 } from 'lucide-react'
import { rankCustomers, levels, threeMonthsAgo } from '../../../shared/customerRankings.mjs'

const money = n => Number(n).toLocaleString('en-IN', {style:'currency',currency:'INR',minimumFractionDigits:0})
const date = value => new Date(value).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'})

export default function ProfileOverview({user, orders, overview, navigate}) {
  const now = new Date(overview.asOf || Date.now())
  const row = rankCustomers([user], orders, now).find(r => r.customer === user)
  const {recent, next, level, history, lifetime, provisional} = row
  const progress = next ? Math.min(99, Math.floor(recent / next.minimum * 100)) : 100
  const latest = history[0]?.order
  const stats = [
    ['All orders', history.length, Package, 'orders'],
    ['In progress', history.filter(({order})=>['pending','processing','shipped'].includes(order.status.toLowerCase())).length, Truck, 'orders'],
    ['Delivered', history.filter(item=>item.delivered).length, CheckCircle2, 'orders'],
    ['Bills ready', history.filter(({order})=>order.billName).length, FileText, 'bills']
  ]
  return <section aria-label="Your account overview" className="mb-6 space-y-4 text-slate-900">
    {overview.message && <div className="flex gap-3 rounded-2xl border border-rose-100 bg-rose-50 p-5">
      <MessageCircle className="shrink-0 text-red-600" size={20}/>
      <div className="min-w-0"><h2 className="text-sm font-bold">A message from IT Saathi</h2>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{overview.message}</p></div>
    </div>}
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Award className="rounded-2xl bg-amber-50 p-2 text-amber-700" size={44}/>
            <div><p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Membership</p>
              <h2 className="text-xl font-black">{level.minimum ? level.name : 'Member'}{provisional && level.minimum ? ' · Provisional' : ''}</h2>
            </div>
          </div>
          <div className="text-sm font-bold">{money(recent)}<span className="block text-xs font-normal text-slate-500">Last 3 months</span></div>
        </div>
        <div className="mb-2 mt-5 flex justify-between gap-2 text-sm font-bold">
          <span>{next ? money(next.minimum-recent)+' to reach '+next.name : 'You’ve reached Platinum'}</span><span>{progress}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-red-600" style={{width:progress+'%'}}/></div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {levels.map(tier=><div key={tier.name} className={'rounded-xl border p-2 text-center text-xs '+(tier===level?'border-red-300 bg-red-50 text-red-800':'border-slate-100 bg-slate-50')}>
            <strong className="block">{tier.name}</strong>{money(tier.minimum)}
          </div>)}
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">{date(threeMonthsAgo(now))} – {date(now)} IST · Account orders only. Pending, processing and shipped orders count provisionally until delivery. Cancelled orders are excluded.</p>
      </div>
      <div className="grid grid-cols-2 gap-px border-t border-slate-100 bg-slate-100 sm:grid-cols-4">
        {stats.map(([label,value,Icon,tab])=><button key={label} onClick={()=>navigate(tab)} className="bg-white p-4 text-left hover:bg-rose-50">
          <Icon size={17} className="mb-2 text-red-600"/><strong className="block text-xl">{value}</strong><span className="text-xs text-slate-600">{label}</span>
        </button>)}
      </div>
      {latest && <button onClick={()=>navigate('orders')} className="flex w-full flex-wrap items-center gap-3 border-t border-slate-100 p-5 text-left text-sm hover:bg-slate-50">
        <div className="mr-auto"><span className="block text-xs text-slate-500">Latest order · {date(latest.createdAt)}</span>
          <strong>{latest.orderId} · {money(latest.totalAmount)}</strong>
          {latest.trackingNumber && <span className="block break-all text-xs">Tracking ID {latest.trackingNumber}</span>}</div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{latest.status}</span><ArrowRight size={16}/>
      </button>}
      <div className="flex flex-wrap gap-x-5 gap-y-2 bg-slate-50 px-5 py-4 text-xs text-slate-600">
        {user.companyName && <strong className="break-all">{user.companyName}</strong>}
        {user.createdAt && <span>Member since {date(user.createdAt)}</span>}
        <span>Lifetime delivered <strong>{money(lifetime)}</strong></span>
        <button className="font-bold text-red-700" onClick={()=>navigate('addresses')}>{user.addresses?.length || 0} saved addresses</button>
      </div>
    </div>
  </section>
}
