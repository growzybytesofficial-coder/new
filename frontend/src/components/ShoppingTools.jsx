import { isProductOutOfStock } from '../../../shared/cartStock.mjs';
﻿import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftRight, History, X } from 'lucide-react'
import { formatPriceAmount } from '../../../shared/price.mjs'
import CartProductImage from './CartProductImage'

const historyKey = 'itsaathi_recent_products'
const price = item => '₹' + formatPriceAmount(item.price)

function recentSlugs() {
  try {
    const list = JSON.parse(localStorage.getItem(historyKey))
    return Array.isArray(list) ? list.filter(s => typeof s === 'string').slice(0, 8) : []
  } catch { return [] }
}

export function useProductHistory(slug) {
  useEffect(() => {
    if (!slug) return
    const list = [slug, ...recentSlugs().filter(s => s !== slug)]
    try { localStorage.setItem(historyKey, JSON.stringify(list.slice(0, 8))) } catch { /* Storage unavailable */ }
  }, [slug])
}

export function RecentlyViewed({ products }) {
  const [slugs, setSlugs] = useState(recentSlugs)
  const items = slugs.map(slug => products.find(p => p.slug === slug)).filter(Boolean)
  if (!items.length) return null
  return (
    <section className="container-main" aria-label="Recently viewed">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-black"><History size={19} className="text-red-600" /> Recently viewed</h2>
        <button type="button" className="min-h-11 text-xs font-bold text-red-700" onClick={() => {
          try { localStorage.removeItem(historyKey) } catch { /* Clear the visible list too */ }
          setSlugs([])
        }}>Clear history</button>
      </div>
      <div className="flex snap-x gap-3 overflow-x-auto pb-3">
        {items.map(item => (
          <Link key={item.slug} to={'/product/' + item.slug} className="flex w-60 shrink-0 snap-start items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 hover:border-red-300">
            <span className="size-16 shrink-0"><CartProductImage item={item} /></span>
            <span className="min-w-0 text-xs font-bold"><span className="line-clamp-2 break-words">{item.name}</span>
              <span className="mt-1 block text-red-700">{price(item)}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

export function CompareProducts({ product, products }) {
  const dialog = useRef(null)
  const [query, setQuery] = useState('')
  const [slug, setSlug] = useState('')
  const other = products.find(p => p.slug === slug)
  if (products.length < 2) return null
  const matches = products.filter(p => p.slug !== product.slug &&
    [p.name, p.sku, p.category].some(v => String(v || '').toLowerCase().includes(query.trim().toLowerCase())))
    .sort((a,b) => Number(b.category === product.category) - Number(a.category === product.category))
  const pair = [product, other]
  return <>
    <button type="button" className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-sm font-bold hover:border-red-400"
      onClick={() => dialog.current.showModal()}><ArrowLeftRight size={16} /> Compare products</button>
    <dialog ref={dialog} aria-label="Compare products" className="comparison m-auto w-[94vw] max-w-xl max-h-[85dvh] rounded-3xl bg-white text-slate-900 backdrop:bg-slate-950/60">
      <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-2">
        <h2 className="font-black">Compare products</h2>
        <button type="button" aria-label="Close comparison" className="grid size-11 place-items-center" onClick={() => dialog.current.close()}><X size={20} /></button>
      </div>
      <div className="space-y-3 p-4 text-sm [overflow-wrap:anywhere]">
        {!other ? <>
          <p>Compare <strong>{product.name}</strong> with</p>
          <input type="search" aria-label="Find another product" placeholder="Search by name, SKU or category" value={query}
            onChange={e => setQuery(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-3 text-base" />
          {!matches.length && <p>No matches. Try a different name or SKU.</p>}
          {matches.slice(0, 30).map(item => (
            <button type="button" key={item.slug} onClick={() => { setSlug(item.slug); dialog.current.scrollTop = 0 }}
              className="flex w-full items-center gap-3 rounded-xl bg-slate-50 p-2 text-left hover:bg-red-50">
              <span className="size-12 shrink-0"><CartProductImage item={item} /></span>
              <span className="min-w-0 flex-1 font-bold">{item.name}<small className="block font-normal">{item.sku}</small></span>
              <strong>{price(item)}</strong>
            </button>
          ))}
          {matches.length > 30 && <p>Showing 30 of {matches.length}. Search to narrow the list.</p>}
        </> : <>
          <button type="button" className="min-h-10 font-bold text-red-700" onClick={() => { setSlug(''); setQuery('') }}>Change product</button>
          <div className="grid grid-cols-2 gap-3">
            {pair.map(item => <Link key={item.slug} to={'/product/' + item.slug} onClick={() => dialog.current.close()} className="font-bold underline">
              <span className="mb-2 block h-24"><CartProductImage item={item} /></span>{item.name}
            </Link>)}
          </div>
          {[
            ['Price', price],
            ['Availability', p => Number(p.stock) > 0 && !isProductOutOfStock(p) ? 'In stock' : 'Out of stock'],
            ['SKU', p => p.sku || '—'],
            ['Specifications', p => p.specs?.join('\n') || p.short || '—']
          ].map(([label, value]) => <div key={label} className="border-t border-slate-200 pt-2">
            <h3 className="mb-1 text-xs font-bold text-slate-500">{label}</h3>
            <div className="grid grid-cols-2 gap-3 whitespace-pre-line">{pair.map(p => <div key={p.slug}>{value(p)}</div>)}</div>
          </div>)}
        </>}
      </div>
    </dialog>
  </>
}
