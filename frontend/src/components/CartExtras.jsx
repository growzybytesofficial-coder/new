import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, BadgePercent, PackageOpen, ShoppingBag } from 'lucide-react'
import { stockIssue } from '../../../shared/cartStock.mjs'
import { formatPriceAmount } from '../../../shared/price.mjs'
import { calculateBulkPricing, getProductBulkPricing } from '../utils/bulkPricing'
import { useCart } from '../context/CartContext'
import CartProductImage from './CartProductImage'

const panel = 'rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5'
const money = amount => '₹' + formatPriceAmount(amount)

function offerFor(product, current = 0) {
  const base = Number(product.baseUnitPrice ?? product.price)
  const reference = current ? product.unitPrice : Math.max(base, Number(product.oldPrice) || 0)
  if (!(base > 0)) return
  const quantities = [1, ...getProductBulkPricing(product).map(tier => Number(tier.minQty))]
  for (const qty of quantities) {
    if (qty <= current || stockIssue(product, qty)) continue
    const { unitPrice, lineTotal } = calculateBulkPricing(product, qty, base)
    if (unitPrice >= reference || unitPrice <= 0) continue
    return { product, qty, unitPrice, lineTotal, reference, current }
  }
}

export default function CartExtras({ suggestions = [] }) {
  const { catalog, cartItems, availableItems, addToCart, updateQty } = useCart()
  const { offers, categories } = useMemo(() => {
    const seen = new Set([...cartItems, ...suggestions].map(item => item.slug))
    const deals = availableItems.map(item => offerFor(item, Number(item.qty))).filter(Boolean)
    const groups = new Map()
    for (const item of catalog) {
      if (stockIssue(item, 1)) continue
      if (item.category) groups.set(item.category, (groups.get(item.category) || 0) + 1)
      if (seen.has(item.slug) || deals.length >= 4 || availableItems.length >= 100) continue
      const deal = offerFor(item)
      if (deal) deals.push(deal)
    }
    return { offers: deals.slice(0, 4), categories: [...groups].sort((a,b) => b[1] - a[1]).slice(0, 6) }
  }, [catalog, cartItems, availableItems, suggestions])
  const savings = availableItems.reduce((sum, item) => sum + Math.max(0, item.grossAmount - item.lineTotal), 0)
  return <>
    {offers.length > 0 && <section className={panel}>
      <h2 className="flex items-center gap-2 text-lg font-black tracking-tight"><BadgePercent className="text-red-600" /> Product offers</h2>
      <p className="mt-1 text-xs text-slate-500">Compare unit prices and the total for each quantity.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {offers.map(({ product, qty, unitPrice, reference, lineTotal, current }) =>
          <article key={product.slug} className="flex flex-col rounded-2xl border border-slate-200 p-3">
            <Link to={'/product/' + product.slug} className="flex flex-1 items-center gap-3">
              <div className="h-16 w-16 shrink-0 rounded-xl bg-slate-50 p-1"><CartProductImage item={product} /></div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-emerald-700">Save {money(reference - unitPrice)} per unit</p>
                <h3 className="my-1 line-clamp-2 break-words text-xs font-bold">{product.name}</h3>
                <p className="text-sm font-black">{money(unitPrice)} <s className="text-xs font-normal text-slate-500">{money(reference)}</s></p>
              </div>
            </Link>
            <button type="button" onClick={() => current ? updateQty(product.slug, qty) : addToCart(product, qty)}
              className="mt-3 rounded-xl bg-red-50 px-2 py-3 text-xs font-bold text-red-700 hover:bg-red-600 hover:text-white">
              {current ? 'Change quantity to ' : 'Add '}{qty} · {money(lineTotal)} total
            </button>
          </article>)}
      </div>
    </section>}
    {categories.length > 0 && <section className={panel}>
      <h2 className="flex items-center gap-2 text-lg font-black tracking-tight"><ShoppingBag size={19} /> Shop by category</h2>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {categories.map(([name, count]) => <Link key={name} to={'/shop?category=' + encodeURIComponent(name)}
          className="rounded-xl bg-slate-50 p-3 text-xs font-bold hover:bg-red-50 hover:text-red-700">
          <ArrowUpRight className="float-right" size={15} />{name}
          <span className="mt-1 block font-normal text-slate-500">{count} in stock</span>
        </Link>)}
      </div>
    </section>}
    <section className={panel}>
      <h2 className="flex items-center gap-2 text-lg font-black"><PackageOpen size={20} /> Before you order</h2>
      {savings > 0 && <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">
        You save {money(savings)} with quantity discounts and instant cashback.
      </p>}
      <details className="mt-3 border-b border-slate-100 py-3 text-xs">
        <summary className="cursor-pointer font-bold">Where will my order be delivered?</summary>
        <p className="mt-2 leading-5 text-slate-600">Check the shipping address under Dispatch Information. Change it for this order or choose a saved address. A separate billing address only changes the invoice.</p>
      </details>
      <details className="py-3 text-xs">
        <summary className="cursor-pointer font-bold">How do I check my final price?</summary>
        <p className="mt-2 leading-5 text-slate-600">Quantity pricing updates automatically. Apply a voucher above, then review discounts, included GST and the amount due in Order Summary.</p>
      </details>
    </section>
  </>
}
