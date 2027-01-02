import { DEFAULT_ADMIN_INVOICE as store } from '../../../shared/orderInvoice.mjs'

export async function lookupBusiness(gstin, config = process.env) {
  if (gstin === store.companyGstin) {
    return { companyName: store.bankAccountName, address: store.companyAddress,
      area: 'Kalindi Vihar', pincode: store.companyAddress.match(/\b\d{6}\b/)?.[0], source: 'store' }
  }
  // A saved API key alone must never enable credit-consuming requests.
  const key = config.GSTINCHECK_API_KEY
  if (config.GSTINCHECK_ENABLED !== 'true' || !key) return null
  const response = await fetch('https://sheet.gstincheck.co.in/check/' + encodeURIComponent(key) + '/' + gstin,
    { signal: AbortSignal.timeout(7000), redirect: 'error' })
  if (!response.ok) return null
  const { data } = await response.json()
  if (data?.gstin !== gstin || !(data.lgnm || data.tradeNam)) return null
  const a = data.pradr?.addr || {}
  return {
    companyName: String(data.lgnm || data.tradeNam).slice(0, 255),
    address: [a.flno, a.bno, a.bnm, a.st, a.loc].filter(Boolean).join(', ').slice(0, 500),
    area: String(a.locality || a.loc || '').slice(0, 150),
    pincode: /^\d{6}$/.test(a.pncd) ? String(a.pncd) : '',
    city: String(a.city || a.dst || '').slice(0, 100),
    state: String(a.stcd || '').slice(0, 100),
    source: 'gst'
  }
}
