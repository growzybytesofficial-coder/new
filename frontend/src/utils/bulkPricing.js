import { priceLine } from '../../../shared/price.mjs';
export const DEFAULT_BULK_PRICING = [
  { minQty: 5, type: 'discount', value: 5 },
  { minQty: 20, type: 'discount', value: 12 },
  { minQty: 50, type: 'discount', value: 20 },
]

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
