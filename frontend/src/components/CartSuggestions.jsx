import BulkOffer from '../components/BulkOffer'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Pause, Play, Plus, ShoppingBag } from 'lucide-react'
import { stockIssue } from '../../../shared/cartStock.mjs'
import { MIN_ORDER } from '../../../shared/orderPolicy.mjs'
import { formatPriceAmount } from '../../../shared/price.mjs'
import { useCart } from '../context/CartContext'
import CartProductImage from './CartProductImage'
import CartExtras from './CartExtras'

function move(track, direction) {
  if (!track || track.children.length < 2) return
  const step = track.children[1].offsetLeft - track.children[0].offsetLeft
  const end = track.scrollWidth - track.clientWidth
  let left = (Math.round(track.scrollLeft / step) + direction) * step
  if (left > end + 2) left = 0
  if (left < 0) left = end
  track.scrollTo({ left, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}

export default function CartSuggestions() {
  const { catalog, cartItems, availableItems, subtotal, addToCart } = useCart()
  const suggestions = useMemo(() => {
    const ids = new Set(cartItems.map(item => String(item.id)))
    const slugs = new Set(cartItems.map(item => item.slug))
    const categories = new Set(availableItems.flatMap(item => item.categories || [item.category]).filter(Boolean))
    const related = []
    const other = []
    for (const product of catalog) {
      if (ids.has(String(product.id)) || slugs.has(product.slug) || stockIssue(product, 1) || !(product.price > 0)) continue
      const matches = (product.categories || [product.category]).some(category => categories.has(category))
      if (matches) related.push(product)
      else if (other.length < 16) other.push(product)
      if (related.length === 16) break
    }
    const products = [...related, ...other]
    return products.slice(0, Math.min(12, Math.max(5, products.length - 4)))
  }, [catalog, cartItems, availableItems])

  const track = useRef(null)
  const [scrollable, setScrollable] = useState(false)
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [hover, setHover] = useState(false)
  const visible = suggestions.length > 0 && availableItems.length < 100
  useEffect(() => {
    const node = track.current
    if (!node) return
    const observer = new ResizeObserver(() => setScrollable(node.scrollWidth > node.clientWidth + 2))
    observer.observe(node)
    return () => observer.disconnect()
  }, [visible, suggestions.length])
  useEffect(() => {
    if (!visible || !scrollable || paused || hover) return
    const timer = setInterval(() => {
      const node = track.current
      if (!document.hidden && node?.children.length > 1 && !node.contains(document.activeElement)) move(node, 1)
    }, 4000)
    return () => clearInterval(timer)
  }, [visible, scrollable, paused, hover, suggestions.length])

  if (!visible) return <CartExtras />
  const remaining = MIN_ORDER - subtotal
  return (
    <>
    <section aria-label="Suggested products" aria-roledescription="carousel"
      onPointerEnter={e => { if (e.pointerType === 'mouse') setHover(true) }}
      onPointerLeave={() => setHover(false)}
      className="min-w-0 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-black tracking-tight text-slate-900">Anything else you need?</h2>
        <div className="flex items-center gap-2">
        <Link to="/shop" className="flex items-center gap-1 text-xs font-bold text-red-600 hover:underline">
          View all products <ArrowRight size={14} />
        </Link>
        {scrollable && <div className="flex gap-1 text-slate-700 [&>button]:rounded-full [&>button]:border [&>button]:border-slate-200 [&>button]:p-2">
          <button type="button" aria-label="Previous product" onClick={() => move(track.current, -1)}><ChevronLeft size={17} /></button>
          <button type="button" aria-label={paused ? 'Play carousel' : 'Pause carousel'} onClick={() => setPaused(!paused)}>
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
          <button type="button" aria-label="Next product" onClick={() => move(track.current, 1)}><ChevronRight size={17} /></button>
        </div>}
        </div>
      </div>
      <div ref={track} className="mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto [scrollbar-width:none]">
        {suggestions.map(product => (
          <article key={product.slug} className="flex min-w-0 shrink-0 basis-[calc(50%_-_0.375rem)] snap-start flex-col rounded-2xl border border-slate-200 p-2.5 sm:basis-[calc(33.333%_-_0.5rem)] sm:p-3 xl:basis-[calc(25%_-_0.5625rem)]">
            <Link to={`/product/${product.slug}`} className="flex-1 hover:text-red-600">
              <div className="mb-3 h-24 rounded-xl bg-slate-50 p-2">
                <CartProductImage item={product} />
              </div>
              <p className="truncate text-[10px] font-bold uppercase text-slate-500">{product.category}</p>
              <h3 className="mt-1 line-clamp-2 break-words text-xs font-bold leading-4">{product.name}</h3>
            </Link>
            <p className="my-2 text-sm font-black text-slate-900">₹{formatPriceAmount(product.price)}</p>
            <BulkOffer product={product} />
            <button type="button" onClick={() => addToCart(product)} aria-label={`Add ${product.name} to cart`}
              className="flex min-h-10 items-center justify-center gap-1 rounded-xl bg-red-50 text-xs font-bold text-red-700 transition hover:bg-red-600 hover:text-white">
              <Plus size={15} /> Add to cart
            </button>
          </article>
        ))}
      </div>
      <div role="status" className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs font-semibold text-slate-700">
        {remaining > 0
          ? <><ShoppingBag size={16} className="shrink-0 text-red-600" /> Add ₹{formatPriceAmount(remaining)} more to reach the minimum order.</>
          : <><CheckCircle2 size={16} className="shrink-0 text-emerald-600" /> Minimum order met · Cart subtotal ₹{formatPriceAmount(subtotal)}</>}
      </div>
    </section>
    <CartExtras suggestions={suggestions} />
    </>
  )
}
