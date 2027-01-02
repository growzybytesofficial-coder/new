import { isProductOutOfStock } from '../../../shared/cartStock.mjs';
export function catalogHighlights(products) {
  const available = products.filter(item => Number(item.stock) > 0 && !isProductOutOfStock(item) && item.isActive !== false)
  const best = available.filter(item => /^best[\s_-]*sellers?$/i.test(String(item.badge || '').trim()))
  const featured = available.filter(item => String(item.section || '').trim().toLowerCase() === 'featured'
    || String(item.badge || '').trim().toLowerCase() === 'popular')
  const deals = available.filter(item => Number(item.oldPrice) > Number(item.price))
  const matches = pattern => available.filter(item =>
    [item.name, item.category, ...(item.categories || [])].some(value => pattern.test(value || '')))

  // Keep the first shelf distinct from the flash deals above it.
  const flash = deals.slice(0, 4)
  const seen = new Set()
  const byCategory = available.filter(item => {
    if (flash.includes(item)) return false
    const category = item.category || item.categories?.[0]
    if (seen.has(category)) return false
    seen.add(category)
    return true
  })
  const picks = [...new Set([...byCategory, ...available.filter(item => !flash.includes(item)), ...flash])]
  return {
    flash,
    label: best.length ? 'Best Sellers' : 'Featured',
    trending: (best.length ? best : featured.length ? featured : picks).slice(0, 8),
    deals: deals.slice(0, 8),
    cctv: matches(/cctv|surveillance|dvr|nvr|bnc/i).slice(0, 8),
    power: matches(/power|smps|converter|adapt[eo]r/i).slice(0, 8),
  }
}
