import { useEffect, useState } from 'react'
import { CheckCircle2, CircleAlert, LoaderCircle, MessageCircle, ShieldCheck, Unplug } from 'lucide-react'
import { apiFetch } from '../utils/api.js'

export default function AiSensyIntegration({ showToast }) {
  const [connected, setConnected] = useState(false)
  const [campaignName, setCampaignName] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const loadConfig = async () => {
    setIsLoading(true)
    try {
      const response = await apiFetch('/api/aisensy/config')
      const data = await response.json()
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not load AiSensy settings')
      setConnected(Boolean(data.connected))
      setCampaignName(data.campaignName || '')
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { loadConfig() }, [])

  const saveConfig = async (event) => {
    event.preventDefault()
    setIsSaving(true)
    setError('')
    try {
      const response = await apiFetch('/api/aisensy/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey, campaignName }),
      })
      const data = await response.json()
      if (!response.ok || !data.success) throw new Error(data.message || 'AiSensy settings could not be saved')
      setConnected(true)
      setApiKey('')
      setCampaignName(data.campaignName)
      showToast('AiSensy settings saved securely')
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setIsSaving(false)
    }
  }

  const disconnect = async () => {
    if (!window.confirm('Remove the saved AiSensy API key?')) return
    setIsSaving(true)
    try {
      const response = await apiFetch('/api/aisensy/config', { method: 'DELETE' })
      const data = await response.json()
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not remove AiSensy settings')
      setConnected(false)
      setApiKey('')
      setCampaignName('')
      showToast('AiSensy disconnected')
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
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><MessageCircle size={19} /></div>
          <div>
            <h3 className="text-sm font-black text-slate-900">AiSensy WhatsApp</h3>
            <p className="mt-0.5 text-[11px] text-slate-500">Send approved API campaign templates for orders</p>
          </div>
        </div>
        {isLoading ? <LoaderCircle size={16} className="animate-spin text-slate-400" /> : (
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${connected ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
            {connected ? <CheckCircle2 size={12} /> : <CircleAlert size={12} />}
            {connected ? 'Key saved' : 'Not configured'}
          </span>
        )}
      </div>

      <form onSubmit={saveConfig} className="space-y-3 p-5">
        {error && <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-3 text-xs font-semibold text-red-700">{error}</div>}
        <div className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-[11px] text-emerald-800">
          <ShieldCheck size={14} className="mt-0.5 shrink-0" />
          <p>API key is encrypted on the backend. AiSensy accepts messages only for live campaigns with approved templates.</p>
        </div>
        <label className="block space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">AiSensy API Campaign key {connected && '(leave blank to keep saved key)'}</span>
          <input
            type="password"
            autoComplete="new-password"
            required={!connected}
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Exact live API campaign name</span>
          <input
            required
            value={campaignName}
            onChange={(event) => setCampaignName(event.target.value)}
            placeholder="Campaign name from AiSensy"
            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" disabled={isSaving || isLoading} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50">
            {isSaving ? <LoaderCircle size={14} className="animate-spin" /> : <MessageCircle size={14} />}
            {isSaving ? 'Saving…' : connected ? 'Save settings' : 'Save AiSensy settings'}
          </button>
          {connected && <button type="button" onClick={disconnect} disabled={isSaving} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:border-red-200 hover:text-red-600 disabled:opacity-50"><Unplug size={14} /> Disconnect</button>}
        </div>
      </form>
    </section>
  )
}
