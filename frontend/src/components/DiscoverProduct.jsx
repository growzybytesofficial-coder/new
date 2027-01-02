import { isProductOutOfStock } from '../../../shared/cartStock.mjs';
﻿import { useEffect, useMemo, useState } from 'react'
import { Shuffle, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatPriceAmount } from '../../../shared/price.mjs'
import CartProductImage from './CartProductImage'

function pick(items, previous) {
  const pool = items.length > 1 ? items.filter(item => item.slug !== previous) : items
  return pool[Math.floor(Math.random() * pool.length)]?.slug
}

export default function DiscoverProduct({ products }) {
  const available = useMemo(() => products.filter(p => p.slug && p.name && Number(p.stock) > 0 && !isProductOutOfStock(p) && Number(p.price) > 0), [products])
  const [slug, setSlug] = useState('')
  const item = available.find(p => p.slug === slug)

  useEffect(() => {
    if (!available.length) return
    if (!item) {
      let previous
      try { previous = localStorage.getItem('lastDiscovery') } catch { /* Private browsing */ }
      setSlug(pick(available, previous))
    } else {
      try { localStorage.setItem('lastDiscovery', item.slug) } catch { /* Storage is optional */ }
    }
  }, [available, item])

  if (!item) return null
  return (
    <aside className="discovery max-w-lg rounded-2xl p-3 text-white" aria-label="Discover products">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-bold tracking-wide">
          <Sparkles size={16} className="text-amber-300" /> Discover something new
        </span>
        {available.length > 1 && (
          <button type="button" onClick={() => setSlug(pick(available, slug))}
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-white/15 px-3 text-xs font-bold hover:bg-white/25 active:scale-95">
            <Shuffle key={slug} size={15} /> Shuffle
          </button>
        )}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <Link key={slug} to={'/product/' + slug} className="discovery-item mt-2 flex items-center gap-3 rounded-xl bg-white p-2 text-slate-900">
          <span className="size-16 shrink-0 rounded-lg bg-slate-50 p-1"><CartProductImage item={item} /></span>
          <span className="min-w-0 flex-1">
            <strong className="line-clamp-2 text-sm leading-snug [overflow-wrap:anywhere]">{item.name}</strong>
            <span className="mt-1 flex flex-wrap items-center justify-between gap-1 text-sm font-black text-red-700">
              ₹{formatPriceAmount(item.price)}
              <span className="text-xs font-bold text-slate-600">View details →</span>
            </span>
          </span>
        </Link>
      </div>
    </aside>
  )
}
