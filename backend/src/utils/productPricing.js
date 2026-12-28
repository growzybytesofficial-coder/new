import { priceLine } from '../../../shared/price.mjs';
import { getWholesalePrice } from './storefrontProduct.js';

export const DEFAULT_BULK_PRICING = [
  { minQty: 5, type: 'discount', value: 5 },
  { minQty: 20, type: 'discount', value: 12 },
  { minQty: 50, type: 'discount', value: 20 },
];

const invalidBulkPricing = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
};

export const normalizeBulkPricing = (value) => {
  if (value === undefined || value === null) return null;

  let tiers = value;
  if (typeof tiers === 'string') {
    try {
      tiers = JSON.parse(tiers);
    } catch {
      throw invalidBulkPricing('Bulk pricing must be valid JSON.');
    }
  }
  if (!Array.isArray(tiers) || tiers.length > 100) {
    throw invalidBulkPricing('Bulk pricing must be an array with no more than 100 tiers.');
  }

  const seenQuantities = new Set();
  return tiers.map((tier, index) => {
    const minQty = Number(tier?.minQty);
    const type = tier?.type;
    const amount = Number(tier?.value);
    if (!Number.isSafeInteger(minQty) || minQty < 1 || minQty > 1000000) {
      throw invalidBulkPricing(`Bulk pricing tier ${index + 1} needs a minimum quantity between 1 and 1,000,000.`);
    }
    if (seenQuantities.has(minQty)) {
      throw invalidBulkPricing('Each bulk pricing tier must have a different minimum quantity.');
    }
    seenQuantities.add(minQty);

    if (!['discount', 'cashback'].includes(type)) {
      throw invalidBulkPricing(`Bulk pricing tier ${index + 1} has an invalid benefit type.`);
    }
    if (!Number.isFinite(amount) || amount < 0 ||
      (type === 'discount' && amount > 100) ||
      (type === 'cashback' && amount > 1000000)) {
      throw invalidBulkPricing(`Bulk pricing tier ${index + 1} has an invalid benefit amount.`);
    }
    return { minQty, type, value: Math.round(amount * 100) / 100 };
  }).sort((left, right) => left.minQty - right.minQty);
};

export const getBulkPricingTiers = (product) => (
  Array.isArray(product?.bulkPricing) ? product.bulkPricing : DEFAULT_BULK_PRICING
);

export const getBulkPricingTier = (product, quantity) => (
  getBulkPricingTiers(product).reduce((activeTier, tier) => {
    if (Number(tier.minQty) > quantity) return activeTier;
    if (!activeTier || Number(tier.minQty) > Number(activeTier.minQty)) return tier;
    return activeTier;
  }, null)
);

export const calculateProductPricing = (product, quantity, basePrice = getWholesalePrice(product)) => {
  const tier = getBulkPricingTier(product, quantity);
  return priceLine(basePrice, quantity, tier);
};
