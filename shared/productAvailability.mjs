import { hasOutOfStockBadge, isProductOutOfStock } from './cartStock.mjs'

export const promotions = ['Best Seller', 'Popular', 'New', 'Sale', 'Hot Deal', 'Limited Stock']

export function inventoryStatus(row) {
  if (isProductOutOfStock(row)) return 'SoldOut'
  return Number(row.stock) <= Number(row.stockAlertQty ?? 5) ? 'LowStock' : 'Healthy'
}

export function promotionPatch(product, badge) {
  return hasOutOfStockBadge(product)
    ? { badge: 'Out of Stock', savedPromoBadge: badge || null }
    : { badge: badge || 'In Stock', savedPromoBadge: null }
}

export function promotionFor(product) {
  const value = hasOutOfStockBadge(product) ? product.savedPromoBadge : product.badge
  return !value || /^in stock$/i.test(value) ? '' : value
}



export function setAvailability(product, available, quantity = product.stock) {
  const promotion = promotionFor(product)
  if (!available) return { ...product, badge: 'Out of Stock', savedPromoBadge: promotion || null }
  const stock = Number(quantity)
  if (!Number.isSafeInteger(stock) || stock < 1 || stock > 2147483647) throw new Error('Enter a positive whole quantity.')
  return { ...product, stock, badge: promotion || 'In Stock', savedPromoBadge: null }
}
