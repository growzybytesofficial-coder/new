import { useEffect, useState } from 'react'
import { CheckCircle2, CircleAlert, LoaderCircle, Plug, ShieldCheck, Truck, Unplug } from 'lucide-react'
import { apiFetch } from '../utils/api.js'

export default function ShipmozoIntegration({ showToast, onConnectionChange }) {
  const [status, setStatus] = useState({ connected: false, defaultWarehouseId: '' })
  const [warehouses, setWarehouses] = useState([])
  const [publicKey, setPublicKey] = useState('')
  const [privateKey, setPrivateKey] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    onConnectionChange?.(isLoading || error ? null : status.connected)
  }, [isLoading, error, status.connected, onConnectionChange])

  const loadStatus = async () => {
    setIsLoading(true)
    setError('')
    setWarehouses([])
    try {
      const response = await apiFetch('/api/shipmozo/status')
      const data = await response.json()
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not load Shipmozo status')
      setStatus(data)
      if (data.connected) {
        const warehouseResponse = await apiFetch('/api/shipmozo/warehouses')
        const warehouseData = await warehouseResponse.json()
        if (!warehouseResponse.ok || !warehouseData.success) throw new Error(warehouseData.message || 'Unable to load pickup warehouses')
        setWarehouses(warehouseData.warehouses || [])
      }
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { loadStatus() }, [])

  const connect = async (event) => {
    event.preventDefault()
    setIsSaving(true)
    setError('')
    try {
      const response = await apiFetch('/api/shipmozo/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publicKey, privateKey }),
      })
      const data = await response.json()
      if (!response.ok || !data.success) throw new Error(data.message || 'Shipmozo connection failed')
      setStatus({ connected: true, defaultWarehouseId: data.defaultWarehouseId || '' })
      setWarehouses(data.warehouses || [])
      setPublicKey('')
      setPrivateKey('')
      showToast('Shipmozo connected successfully')
    } catch (connectError) {
      setError(connectError.message)
    } finally {
      setIsSaving(false)
    }
  }

  const updateWarehouse = async (defaultWarehouseId) => {
    setStatus((current) => ({ ...current, defaultWarehouseId }))
    try {
      const response = await apiFetch('/api/shipmozo/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ defaultWarehouseId }),
      })
      const data = await response.json()
      if (!response.ok || !data.success) throw new Error(data.message || 'Warehouse setting could not be saved')
      showToast('Shipmozo pickup warehouse saved')
    } catch (saveError) {
      setError(saveError.message)
      loadStatus()
    }
  }

  const disconnect = async () => {
    if (!window.confirm('Disconnect Shipmozo. Existing shipment tracking numbers will remain on orders.')) return
    setIsSaving(true)
    try {
      const response = await apiFetch('/api/shipmozo/connection', { method: 'DELETE' })
      const data = await response.json()
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not disconnect Shipmozo')
      setStatus({ connected: false, defaultWarehouseId: '' })
      setWarehouses([])
      showToast('Shipmozo disconnected')
    } catch (disconnectError) {
      setError(disconnectError.message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 bg-slate-50 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600"><Truck size={19} /></div>
          <div>
            <h3 className="text-sm font-black text-slate-900">Shipmozo Logistics</h3>
            <p className="mt-0.5 text-[11px] text-slate-500">Courier booking, pickup, labels and tracking</p>
          </div>
        </div>
        {isLoading ? <LoaderCircle size={16} className="animate-spin text-slate-400" /> : (
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${status.connected ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
            {status.connected ? <CheckCircle2 size={12} /> : <CircleAlert size={12} />}
            {status.connected ? (error ? 'Check connection' : 'Verified') : 'Not connected'}
          </span>
        )}
      </div>

      <div className="space-y-4 p-5">
        {error && <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-3 text-xs font-semibold text-red-700">{error}</div>}

        {status.connected ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-xs text-emerald-800">
              <ShieldCheck size={15} className="mt-0.5 shrink-0" />
              <p>API keys are encrypted on the server. Shipment bookings are started manually from each order.</p>
            </div>
            <div className="space-y-2 rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs text-blue-950">
              <strong>Automatic shipment updates</strong>
              <p>Paste this private URL into Shipmozo Shipping Notifications under Webhook. Enable shipment events and use the store order ID in Shipmozo. Copy again after changing API keys.</p>
              <button type="button" className="rounded-lg bg-blue-900 px-3 py-2 font-bold text-white"
                onClick={async () => {
                  try {
                    const response = await apiFetch('/api/shipmozo/webhook-url')
                    const result = await response.json()
                    if (!response.ok || !result.path) throw new Error(result.message || 'Cannot load webhook URL')
                    const url = new URL(result.path, import.meta.env.VITE_API_URL || window.location.origin)
                    if (url.protocol !== 'https:' || /^(localhost|127[.]0[.]0[.]1)$/.test(url.hostname)) throw new Error('Open the deployed admin with a public HTTPS API to copy the webhook URL.')
                    await navigator.clipboard.writeText(url.href)
                    showToast('Private webhook URL copied')
                  } catch (err) { showToast(err.message, 'error') }
                }}>Copy private webhook URL</button>
            </div>
            {!isLoading && !warehouses.length && <p role="status" className="text-xs text-amber-700">Add a pickup warehouse in Shipmozo and refresh this page before booking.</p>}
            <label className="block space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Default pickup warehouse</span>
              <select
                value={status.defaultWarehouseId}
                onChange={(event) => updateWarehouse(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800"
              >
                <option value="">Choose a warehouse</option>
                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.address_title || warehouse.name || `Warehouse ${warehouse.id}`} — {warehouse.pincode || warehouse.pin_code || ''}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" disabled={isSaving || isLoading} onClick={loadStatus} className="mr-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
              Verify live connection
            </button>
            <button type="button" disabled={isSaving} onClick={disconnect} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:border-red-200 hover:text-red-600 disabled:opacity-50">
              <Unplug size={14} /> Disconnect Shipmozo
            </button>
          </div>
        ) : (
          <form onSubmit={connect} className="space-y-3">
            <p className="text-xs leading-relaxed text-slate-500">Enter the Public Key and Private Key from Shipmozo → Profile → API Keys. We verify the connection and load your pickup warehouses.</p>
            <label className="block space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Public key</span>
              <input required autoComplete="off" value={publicKey} onChange={(event) => setPublicKey(event.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold" />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Private key</span>
              <input required type="password" autoComplete="new-password" value={privateKey} onChange={(event) => setPrivateKey(event.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold" />
            </label>
            <button type="submit" disabled={isSaving || isLoading} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50">
              {isSaving ? <LoaderCircle size={14} className="animate-spin" /> : <Plug size={14} />}
              {isSaving ? 'Verifying credentials…' : 'Connect Shipmozo'}
            </button>
          </form>
        )}
      </div>
    </section>
  )
}
