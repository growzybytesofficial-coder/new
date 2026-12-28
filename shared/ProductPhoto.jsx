import React, { useState } from 'react'
import { ImageOff } from 'lucide-react'
import backups from '../frontend/src/data/cartPhotos.json'

const api = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
const byId = new Map()
for (const [slug, file] of Object.entries(backups)) {
  const id = slug.match(/-(prod-\d+)$/i)?.[1]
  if (id) byId.set(id, file)
}

export function photoSources(product, images = {}) {
  const mapped = images[product.slug]
  if (mapped === null || (mapped === undefined && product.imageRemoved)) return []
  const file = backups[product.slug] || byId.get(String(product.id))
  const urls = [mapped, product.image, product.catalogImage, file && '/cart-photos/' + file]
    .filter(url => typeof url === 'string' && url.trim())
    .map(url => url.startsWith('/') && !url.startsWith('//') ? api + url : url)
  return [...new Set(urls)]
}

export default function ProductPhoto({ product, images, ...props }) {
  const sources = photoSources(product, images)
  return <Photo key={JSON.stringify(sources)} sources={sources} alt={product.name} {...props} />
}

function Photo({ sources, onUnavailable, ...props }) {
  const [index, setIndex] = useState(0)
  const source = sources[index]
  if (!source) return <ImageOff size={24} className="text-slate-400" aria-label="Photo unavailable" />
  return <img {...props} key={source} src={source} decoding="async" referrerPolicy="no-referrer"
    onError={() => {
      if (index + 1 === sources.length) onUnavailable?.(sources[0])
      setIndex(index + 1)
    }} />
}
