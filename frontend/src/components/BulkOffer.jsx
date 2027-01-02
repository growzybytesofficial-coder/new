import { bestBulkOffer } from '../utils/bulkPricing'
import { formatPriceAmount } from '../../../shared/price.mjs'

export default function BulkOffer({ product }) {
  const offer = bestBulkOffer(product)
  if (!offer) return null
  const { tier, unitPrice, qty, maxQty, cashbackPerUnit, hasProductCashback } = offer
  const quantity = maxQty === qty ? qty : maxQty ? qty + '-' + maxQty : qty + '+'
  return (
    <div className="my-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-left leading-tight text-emerald-900">
      <div className="text-[11px] font-bold sm:text-xs">
        {hasProductCashback
          ? <>&#8377;{formatPriceAmount(cashbackPerUnit)} cashback per unit</>
          : <>Up to {Math.min(100, Number(tier.value))}% OFF</>}
      </div>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
        <strong className="text-base font-black tabular-nums sm:text-lg">&#8377;{formatPriceAmount(unitPrice)}</strong>
        <span className="text-[11px] font-semibold">each for {quantity} pcs</span>
      </div>
    </div>
  )
}
