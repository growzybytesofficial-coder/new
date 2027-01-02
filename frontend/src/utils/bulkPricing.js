import { priceLine } from '../../../shared/price.mjs';
import { stockIssue } from '../../../shared/cartStock.mjs'
import { DEFAULT_BULK_PRICING } from '../../../shared/bulkProduct.mjs'
export { DEFAULT_BULK_PRICING }

export const getProductBulkPricing = (product) => (
  [...(Array.isArray(product?.bulkPricing) ? product.bulkPricing : DEFAULT_BULK_PRICING)]
    .sort((left, right) => Number(left.minQty) - Number(right.minQty))
)

export const getBulkPricingTier = (product, quantity) => (
  [...getProductBulkPricing(product)]
    .sort((left, right) => Number(left.minQty) - Number(right.minQty))
    .reduce((activeTier, tier) => (
      Number(tier.minQty) <= quantity ? tier : activeTier
    ), null)
)

export const calculateBulkPricing = (product, quantity, basePrice = product?.price) => {
  const tier = getBulkPricingTier(product, quantity)
  return priceLine(basePrice, quantity, tier);
};

export function bestBulkOffer(product) {
  if (stockIssue(product, 1)) return null
  const tiers = getProductBulkPricing(product)
  let best = null
  for (const [index, tier] of tiers.entries()) {
    const qty = Number(tier.minQty)
    if (stockIssue(product, qty)) continue
    const line = priceLine(product.price, qty, tier)
    const next = Number(tiers[index + 1]?.minQty)
    if (next === qty || line.unitPrice >= line.basePrice) continue
    if (!best || line.unitPrice < best.unitPrice) {
      best = { ...line, qty, maxQty: next <= product.stock ? next - 1 : null }
    }
  }
  return best
}
