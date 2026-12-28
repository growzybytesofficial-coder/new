import { useEffect, useState } from 'react'
import directory from '../../../shared/pinDirectory.mjs'
import { lookupPin } from '../../../shared/pincode.mjs'
import { apiFetch } from '../utils/api'

const normalize = value => value.trim().toLowerCase()
const states = [...new Set(directory.map(row => row[1]))].sort()
const style = 'mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-900 outline-none focus:border-red-500 focus:bg-white'

export default function DeliveryLocation({ city, state, pin, change, token, payment, compact = false }) {
  const [page, setPage] = useState(0)
  const [checked, setChecked] = useState(null)
  const rows = directory.filter(row => normalize(row[1]) === normalize(state))
  const cities = [...new Set(rows.map(row => row[0]))].sort()
  const matches = rows.filter(row => normalize(row[0]) === normalize(city))
  const pins = [...new Set(matches.flatMap(row => row[3].match(/.{6}/g)))].filter(code => code.startsWith(pin)).sort()
  const batch = pin.length === 6 ? (lookupPin(pin) ? [pin] : []) : pins.slice(page, page + 6)
  const query = batch.length && token ? '/api/shipmozo/delivery-pins?payment=' + encodeURIComponent(payment) + '&pins=' + batch.join(',') : ''
  const results = checked?.query === query ? checked.results : null
  useEffect(() => {
    if (!query) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const response = await apiFetch(query, { signal: controller.signal, headers: { Authorization: 'Bearer ' + token } })
        const data = await response.json()
        if (!controller.signal.aborted) setChecked({ query, results: data.results || {} })
      } catch {
        if (!controller.signal.aborted) setChecked({ query, results: {} })
      }
    }, 350)
    return () => { clearTimeout(timer); controller.abort() }
  }, [query, token])

  function enterPin(value) {
    const code = value.replace(/\D/g, '').slice(0, 6)
    setPage(0)
    change('shippingPincode', code)
    const place = lookupPin(code)
    if (place && (!city || !state || !matches.length || !pins.includes(code))) {
      change('shippingCity', place.city)
      change('shippingState', place.state)
    }
  }
  const available = batch.filter(code => results?.[code] === true)
  const status = !query ? (city && state ? 'Enter your 6-digit PIN manually.' : 'Enter a PIN to fill city and state, or choose them for PIN suggestions.')
    : !results ? 'Checking Shipmozo delivery…'
    : pin.length === 6 ? (results[pin] ? 'Shipmozo couriers available for this PIN.' : results[pin] === false ? 'No courier found. Please check your PIN.' : 'Could not verify delivery right now.')
    : available.length ? 'Shipmozo delivery options · Select your PIN'
    : batch.some(code => results[code] == null) ? 'Could not verify all PINs. Enter your PIN manually.' : 'No couriers found for these PINs.'
  const hint = <p role="status" className={'mt-2 text-xs leading-5 ' + (results?.[pin] ? 'text-emerald-700' : 'text-slate-600')}>
    {compact && !query ? 'Delivery coverage unavailable for this PIN.' : status}
  </p>
  if (compact) return hint
  return <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
    {['State', 'City'].map(field => (
      <div key={field}>
        <label htmlFor={'delivery-' + field} className="text-xs font-semibold text-slate-700">{field} *</label>
        <input id={'delivery-' + field} className={style} list={field + '-options'} required maxLength={100}
          autoComplete={field === 'State' ? 'shipping address-level1' : 'shipping address-level2'}
          value={field === 'State' ? state : city} placeholder={field}
          onChange={e => {
            setPage(0)
            change('shipping' + field, e.target.value)
            if (field === 'State' && state) change('shippingCity', '')
            change('shippingPincode', '')
          }} />
        <datalist id={field + '-options'}>{(field === 'State' ? states : cities).map(item => <option key={item} value={item} />)}</datalist>
      </div>
    ))}
    </div>
    <div>
      <label htmlFor="delivery-pin" className="text-xs font-semibold text-slate-700">PIN code *</label>
      <input id="delivery-pin" className={style} value={pin} required inputMode="numeric" autoComplete="shipping postal-code"
        pattern="[0-9]{6}" maxLength={6} placeholder="Choose below or enter 6 digits" onChange={e => enterPin(e.target.value)} />
      {hint}
      {query && pin.length < 6 && <div className="mt-2 flex flex-wrap gap-2">
        {available.map(code => <button type="button" key={code} onClick={() => enterPin(code)}
          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 font-bold text-red-700 hover:bg-red-100">{code}</button>)}
        {page > 0 && <button type="button" onClick={() => setPage(page - 6)} className="p-2 text-xs font-bold">Previous</button>}
        {pins.length > page + 6 && <button type="button" onClick={() => setPage(page + 6)} className="p-2 text-xs font-bold">More PINs →</button>}
      </div>}
    </div>
  </div>
}
