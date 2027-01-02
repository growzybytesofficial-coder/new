import { useState } from 'react'
import { productPatch } from '../../../shared/bulkProduct.mjs'
import { getWholesalePrice, applyPricePercentage, formatPriceAmount } from '../../../shared/price.mjs'
import { promotionFor, promotionPatch, promotions } from '../../../shared/productAvailability.mjs'

const field = 'mt-1 block w-full min-w-0 rounded-lg border border-slate-300 bg-white p-2 text-xs font-semibold text-slate-900 focus:border-red-500'

export default function ProductQuickEdit({ product, products, categories, onSave, onClose }) {
  const [price, setPrice] = useState(String(getWholesalePrice(product)))
  const [search, setSearch] = useState('')
  const [ids, setIds] = useState(() => product.categoryIds?.length ? product.categoryIds :
    categories.filter(c => (product.categories || [product.category]).includes(c.name)).map(c => c.id))
  const [editedCategories, setEditedCategories] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const priceChanged = Number(price) !== getWholesalePrice(product)
  const currentBadge = promotionFor(product)
  const submit = async event => {
    event.preventDefault()
    if (saving) return
    const data = new FormData(event.currentTarget)
    try {
      const sku = data.get('sku').trim().toUpperCase()
      if (!sku && product.sku) throw new Error('Enter a SKU.')
      if (sku && sku !== product.sku?.toUpperCase() && products.some(p => p.id !== product.id && p.sku?.trim().toUpperCase() === sku)) throw new Error('Another product already uses this SKU.')
      const patch = { sku }
      for (const [key, previous] of [['price', getWholesalePrice(product)], ['mrp', product.mrp ?? product.oldPrice], ['stockAlertQty', product.stockAlertQty ?? 5]]) {
        const value = data.get(key)
        if (!value && key === 'mrp') {
          if (previous != null) Object.assign(patch, { mrp: null, oldPrice: null })
        } else if (Number(value) !== Number(previous)) Object.assign(patch, productPatch(product, { key, value, mode: 'set' }))
      }
      if (data.get('badge') !== currentBadge) Object.assign(patch, promotionPatch(product, data.get('badge')))
      if (editedCategories) {
        const names = ids.map(id => categories.find(c => c.id === id)?.name).filter(Boolean)
        if (!ids.length || names.length !== ids.length) throw new Error('Select valid categories.')
        Object.assign(patch, { categoryIds: ids, categories: names, category: names[0] })
      }
      setSaving(true)
      await onSave({ ...product, ...patch })
      onClose()
    } catch (err) { setError(err.message); setSaving(false) }
  }
  return <tr className="quick-product"><td colSpan={8}>
    <form onSubmit={submit} className="rounded-xl border border-red-100 bg-red-50/40 p-3 text-left text-xs font-bold text-slate-700">
      <fieldset disabled={saving} className="min-w-0 space-y-3">
        <legend className="font-black text-slate-900">Quick edit &middot; {product.name}</legend>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <label>SKU<input className={field} name="sku" maxLength={191} defaultValue={product.sku} /></label>
          <label>Wholesale price (INR)<input className={field} name="price" type="number" min="0" step="0.01" required value={price} onChange={e => setPrice(e.target.value)} /></label>
          <label>MRP (INR)<input className={field} name="mrp" type="number" min="0" step="0.01" defaultValue={product.mrp ?? product.oldPrice ?? ''} /></label>
          <label>Low stock at<input className={field} name="stockAlertQty" type="number" min="0" required defaultValue={product.stockAlertQty ?? 5} /></label>
          <label>Badge<select className={field} name="badge" defaultValue={currentBadge}>
            <option value="">No badge</option>
            {[...new Set([...promotions, currentBadge])].filter(Boolean).map(b => <option key={b}>{b}</option>)}
          </select></label>
        </div>
        {priceChanged && <p className="text-amber-900">Retail price INR {formatPriceAmount(applyPricePercentage(Number(price), product.retailPercentage || 0))}. Saving also sets purchase rate to the new wholesale price and supplier margin to zero.</p>}
        <details>
          <summary className="cursor-pointer text-blue-800">Categories ({ids.length}) &middot; {categories.filter(c => ids.includes(c.id)).map(c => c.name).join(', ') || 'Choose categories'}</summary>
          <input className={field} placeholder="Find category" aria-label="Find category" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }} />
          <div className="mt-2 flex max-h-36 flex-wrap gap-2 overflow-auto">
            {categories.filter(c => c.name.toLowerCase().includes(search.toLowerCase())).map(c => <label key={c.id} className="flex items-center gap-1 rounded border bg-white p-2">
              <input type="checkbox" checked={ids.includes(c.id)} onChange={e => { setEditedCategories(true); setIds(e.target.checked ? [...ids,c.id] : ids.filter(id => id !== c.id)) }} />{c.name}
            </label>)}
          </div>
        </details>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <div className="flex gap-2">
          <button className="rounded-lg bg-red-700 px-4 py-2 text-white">{saving ? 'Saving...' : 'Save changes'}</button>
          <button className="rounded-lg border bg-white px-4 py-2" type="button" onClick={onClose}>Cancel</button>
        </div>
      </fieldset>
    </form>
  </td></tr>
}
