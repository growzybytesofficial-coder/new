import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Gift,
  History,
  LockKeyhole,
  ShoppingBag,
  Wallet as WalletIcon,
} from 'lucide-react'
import { apiFetch } from '../utils/api.js'

const formatRupees = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN', {
  maximumFractionDigits: 2,
})}`

export default function Wallet() {
  const [wallet, setWallet] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const token = localStorage.getItem('user_token')

  useEffect(() => {
    let active = true
    let pending = false

    const loadWallet = async () => {
      if (!token) {
        setLoading(false)
        return
      }

      if (pending || document.hidden) return
      pending = true
      try {
        const response = await apiFetch('/api/wallet', {
          headers: { Authorization: `Bearer ${token}` },
        })
        const payload = await response.json()
        if (!response.ok || !payload.success) {
          throw new Error(payload.message || 'Wallet details could not be loaded.')
        }
        if (active) {
          setWallet(payload.wallet)
          setError('')
        }
      } catch (loadError) {
        if (active) setError(loadError.message || 'Wallet details could not be loaded.')
      } finally {
        pending = false
        if (active) setLoading(false)
      }
    }

    loadWallet()
    const timer = window.setInterval(loadWallet, 15000)
    window.addEventListener('focus', loadWallet)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', loadWallet)
      active = false
    }
  }, [token])

  return (
    <section className="section-gap min-h-[70vh]">
      <div className="container-main max-w-5xl">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow"><Gift size={13} /> Rewards wallet</span>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Your wallet</h1>
            <p className="mt-2 max-w-xl text-sm text-slate-500">
              Earn store cashback when your order is delivered, then use it on your next purchase.
            </p>
          </div>
          <Link to="/account" className="btn-secondary rounded-full px-4 py-2.5 text-xs">
            My account
          </Link>
        </div>

        {!token ? (
          <div className="card-shell mx-auto max-w-xl p-8 text-center sm:p-12">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <LockKeyhole size={28} />
            </div>
            <h2 className="mt-5 text-xl font-black text-slate-900">Sign in to view your wallet</h2>
            <p className="mt-2 text-sm text-slate-500">Your wallet and rewards are linked securely to your customer account.</p>
            <Link to="/account" className="btn-primary mt-6">Sign in / Create account</Link>
          </div>
        ) : loading ? (
          <div className="card-shell flex min-h-64 items-center justify-center">
            <div className="h-9 w-9 animate-spin rounded-full border-4 border-red-600 border-t-transparent" aria-label="Loading wallet" />
          </div>
        ) : error ? (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-semibold text-red-700">
            {error}
            <Link to="/account" className="ml-2 underline">Sign in again</Link>
          </div>
        ) : wallet ? (
          <div className="space-y-6">
            <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-slate-950 via-slate-900 to-red-950 p-6 text-white shadow-xl shadow-red-950/15 sm:p-9">
              <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full bg-red-500/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-orange-400/10 blur-3xl" />
              <div className="relative flex flex-col gap-7 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-white/65">
                    <WalletIcon size={16} className="text-red-300" />
                    Available balance
                  </div>
                  <p className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
                    {formatRupees(wallet.balance)}
                  </p>
                  <p className="mt-2 text-xs text-white/60">Ready to use at checkout</p>
                </div>
                <Link to="/shop" className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-black text-red-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-red-50">
                  <ShoppingBag size={16} /> Shop and redeem
                </Link>
              </div>
              {Number(wallet.cashbackPerDeliveredOrder) > 0 && (
                <div className="relative mt-7 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-xs text-white/80">
                  <Gift size={16} className="shrink-0 text-amber-300" />
                  Earn {formatRupees(wallet.cashbackPerDeliveredOrder)} cashback on each delivered order.
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { label: 'Total credited', amount: wallet.totalEarned, icon: ArrowDownLeft, color: 'text-emerald-600 bg-emerald-50' },
                { label: 'Total debited', amount: wallet.totalDebited, icon: ArrowUpRight, color: 'text-red-600 bg-red-50' },
                { label: 'Available now', amount: wallet.balance, icon: WalletIcon, color: 'text-blue-600 bg-blue-50' },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.label} className="card-shell flex items-center gap-4 p-5">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${item.color}`}>
                      <Icon size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-500">{item.label}</p>
                      <p className="mt-1 truncate text-xl font-black text-slate-900">{formatRupees(item.amount)}</p>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="card-shell overflow-hidden">
              <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4 sm:px-6">
                <History size={18} className="text-red-600" />
                <h2 className="font-black text-slate-900">Wallet activity</h2>
                <span className="ml-auto text-[11px] font-semibold text-slate-400">Latest 100 entries</span>
              </div>
              {wallet.transactions.length ? (
                <div className="divide-y divide-slate-100">
                  {wallet.transactions.map((transaction) => {
                    const isCredit = transaction.type === 'credit'
                    return (
                      <div key={transaction.id} className="flex items-center gap-3 px-5 py-4 sm:px-6">
                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isCredit ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                          {isCredit ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-slate-800">{transaction.description}</p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            {new Date(transaction.createdAt).toLocaleString('en-IN')}
                            {transaction.orderId ? ` · ${transaction.orderId}` : ''}
                          </p>
                        </div>
                        <span className={`shrink-0 text-sm font-black ${isCredit ? 'text-emerald-600' : 'text-slate-800'}`}>
                          {isCredit ? '+' : '−'}{formatRupees(transaction.amount)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="px-6 py-12 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <History size={22} />
                  </div>
                  <p className="mt-3 font-bold text-slate-800">No wallet activity yet</p>
                  <p className="mt-1 text-xs text-slate-500">Cashback will appear here after an eligible order is delivered.</p>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}
