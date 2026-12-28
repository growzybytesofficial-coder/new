import { useStoreContent } from '../context/StoreContentContext'
import { MIN_ORDER, minimumLabel } from '../../../shared/orderPolicy.mjs'

export default function OrderNotice({ subtotal }) {
  const { content } = useStoreContent()
  const remaining = Math.round((MIN_ORDER - subtotal) * 100) / 100
  return (
    <div className="bg-red-50 px-3 py-2 text-center text-xs font-bold leading-5 text-red-800">
      <span className="inline-block">{minimumLabel}</span>
      {content?.settings?.codEnabled !== false && (
        <> <span aria-hidden="true" className="mx-1 hidden sm:inline">|</span> <span className="inline-block">Cash on Delivery (COD) available</span></>
      )}
      {remaining > 0 && (
        <p role="status">Add ₹{remaining.toLocaleString('en-IN')} more to place your order.</p>
      )}
    </div>
  )
}
