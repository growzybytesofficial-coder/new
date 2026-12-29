import React, { useEffect, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import { apiFetch } from '../utils/api.js'

const metrics = [
  ['browsers', 'Unique browsers'],
  ['total', 'Total downloads'],
  ['today', 'Today'],
  ['week', 'Last 7 days'],
]

export default function ApkDownloads() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [updated, setUpdated] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    let pending = false
    async function load() {
      if (pending || document.hidden) return
      pending = true
      setLoading(true)
      try {
        const response = await apiFetch('/api/admin/apk-downloads', { signal: controller.signal, cache: 'no-store' })
        if (!response.ok) throw new Error()
        const result = await response.json()
        if (!result.success) throw new Error()
        if (!controller.signal.aborted) {
          setStats(result)
          setUpdated(new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }))
          setError(false)
        }
      } catch {
        if (!controller.signal.aborted) setError(true)
      } finally {
        pending = false
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    load()
    const timer = setInterval(load, 10000)
    document.addEventListener('visibilitychange', load)
    window.addEventListener('focus', load)
    window.addEventListener('pageshow', load)
    return () => {
      controller.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', load)
      window.removeEventListener('focus', load)
      window.removeEventListener('pageshow', load)
    }
  }, [refresh])

  return (
    <section aria-label="APK downloads" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-black text-slate-900">
          <Download size={19} className="text-red-600" /> APK Downloads
        </h2>
        <button type="button" aria-label="Refresh APK downloads" disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-bold hover:bg-slate-50"
          onClick={() => setRefresh(n => n + 1)}>
          <RefreshCw size={15} className={loading ? 'motion-safe:animate-spin' : ''} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-busy={loading}>
        {metrics.map(([key, label]) => (
          <div key={key} className={key === 'browsers' ? 'rounded-xl bg-slate-900 p-4 text-white' : 'rounded-xl bg-slate-50 p-4 text-slate-900'}>
            <dt className="text-xs font-semibold">{label}</dt>
            <dd className="mt-2 break-all text-2xl font-black tabular-nums">{stats ? stats[key].toLocaleString('en-IN') : '—'}</dd>
          </div>
        ))}
      </dl>
      {error && <p role="alert" className="mt-3 text-xs text-red-700">Couldn't refresh download counts. Please retry.</p>}
      {updated && <p className="mt-3 text-xs font-semibold text-slate-600">Last updated {updated} IST · Refreshes every 10 seconds</p>}
      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Full APK transfers from this site since tracking began. Repeat downloads count toward the total.
        Browser cookies estimate unique visitors. Installs are not tracked. Dates use IST.
      </p>
    </section>
  )
}
