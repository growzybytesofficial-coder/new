import { Star } from 'lucide-react'

export default function ProductRating({ product }) {
  const rating = Number(product.rating)
  const hasRating = rating >= 1 && rating <= 5
  // Keep sample scores consistent across cards, quick view and detail pages.
  let seed = 0
  if (!hasRating) {
    for (const char of String(product.slug || product.sku || product.id || product.name)) {
      seed = (seed * 31 + char.charCodeAt(0)) >>> 0
    }
  }
  const score = hasRating ? rating : (40 + seed % 11) / 10
  return (
    <span
      title={hasRating ? undefined : "Sample score, no customer rating yet"}
      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-800">
      <Star size={13} className="fill-amber-400 text-amber-500" />
      {score.toFixed(1)}
    </span>
  )
}
