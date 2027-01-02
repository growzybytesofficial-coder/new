import { promotionFor, promotionPatch, promotions, setAvailability } from './productAvailability.mjs';
import { isProductOutOfStock } from './cartStock.mjs';
import { applyPricePercentage, getWholesalePrice } from './price.mjs';

export const DEFAULT_BULK_PRICING = [
  { minQty: 5, type: 'discount', value: 5 },
  { minQty: 20, type: 'discount', value: 12 },
  { minQty: 50, type: 'discount', value: 20 },
];

export const productFields = [
  { key: 'retailPercentage', label: 'Retail %', min: -99.99, max: 999999.99, unit: '%' },
  { key: 'price', label: 'Wholesale price', min: 0.01, unit: '₹' },
  { key: 'mrp', label: 'MRP', min: 0.01, unit: '₹' },
  { key: 'bulkPricing', label: 'Quantity offers' },
  { key: 'stock', label: 'Stock', integer: true },
  { key: 'stockAlertQty', label: 'Low stock alert', integer: true },
  { key: 'minSaleQty', label: 'Minimum quantity', integer: true, min: 1 },
  { key: 'boxSize', label: 'Box size', min: 1, max: 99999999.99 },
  { key: 'isActive', label: 'Listing status', choices: ['Active', 'Inactive'] },
  { key: 'category', label: 'Category', choices: [] },
  { key: 'availability', label: 'Stock status', choices: ['In Stock', 'Out of Stock'] },
  { key: 'badge', label: 'Badge', choices: ['No badge', ...promotions] },
  { key: 'preOrderStatus', label: 'Pre-order', choices: ['Enabled', 'Disabled'] },
  { key: 'preOrderDays', label: 'Pre-order days', integer: true },
];

export function productValue(row, key) {
  if (key === 'availability') return isProductOutOfStock(row) ? 'Out of Stock' : 'In Stock';
  if (key === 'badge') return promotionFor(row) || 'No badge';
  if (key === 'price') return getWholesalePrice(row);
  if (key === 'bulkPricing') return row.bulkPricing ?? DEFAULT_BULK_PRICING;
  if (key === 'category') return row.categoryIds || [];
  return row[key] ?? null;
}

export function productPatch(row, { key, mode, value, quantity }) {
  const field = productFields.find(f => f.key === key);
  if (!field) throw new Error('Unknown product field');
  if (key === 'bulkPricing') {
    const minQty = Number(quantity);
    if (!Number.isInteger(minQty) || minQty < 1 || minQty > 1000000) throw new Error('Enter a minimum quantity from 1 to 1,000,000');
    const tiers = (row.bulkPricing ?? DEFAULT_BULK_PRICING).filter(t => t.minQty !== minQty);
    if (mode !== 'remove') {
      const amount = Number(value);
      if (!['discount', 'cashback'].includes(mode) || typeof value !== 'string' ||
          !/^\d+(\.\d{1,2})?$/.test(value) || amount > (mode === 'discount' ? 100 : 1000000)) {
        throw new Error('Check offer amount and use at most two decimal places');
      }
      tiers.push({ minQty, type: mode, value: amount });
    }
    if (tiers.length > 100) throw new Error('Maximum 100 offers per product');
    return { bulkPricing: tiers.sort((a, b) => a.minQty - b.minQty) };
  }
  if (field.choices) {
    if (mode !== 'set') throw new Error('Choose Set');
    if (key === 'category' && typeof value === 'string' && value.trim()) return { categoryIds: [value] };
    if (!field.choices.includes(value)) throw new Error('Select an option');
    if (key === 'availability') {
      if (value === 'In Stock' && !(row.stock > 0)) throw new Error('Set a positive stock quantity before marking this item in stock.');
      const { badge, savedPromoBadge } = setAvailability(row, value === 'In Stock');
      return { badge, savedPromoBadge };
    }
    if (key === 'badge') return promotionPatch(row, value === 'No badge' ? '' : value);
    return { [key]: value === field.choices[0] };
  }
  if (typeof value !== 'string' || !/^-?\d+(\.\d{1,2})?$/.test(value)) throw new Error('Enter a number with up to two decimals');
  const amount = Number(value);
  if (field.integer && !Number.isInteger(amount)) throw new Error('Use a whole number');
  const base = productValue(row, key);
  if (mode !== 'set' && (base == null || amount < 0)) throw new Error('Use Set for missing values or negative inputs');
  let result;
  if (mode === 'set') result = amount;
  else if (mode === 'add' || mode === 'subtract') result = (Math.round(base * 100) + (mode === 'add' ? 1 : -1) * Math.round(amount * 100)) / 100;
  else if (field.unit === '₹' && ['raise', 'reduce'].includes(mode)) result = applyPricePercentage(base, mode === 'raise' ? amount : -amount);
  else throw new Error('Invalid operation');
  const min = field.min ?? 0;
  const max = field.max ?? (field.integer ? 4294967295 : 9999999999.99);
  if (!Number.isFinite(result) || result < min || result > max) throw new Error('Result must be between ' + min + ' and ' + max);
  if (key === 'mrp') return { mrp: result, oldPrice: result };
  if (key === 'price' || key === 'retailPercentage') {
    const wholesale = key === 'price' ? result : getWholesalePrice(row);
    const retailPrice = applyPricePercentage(wholesale, key === 'price' ? row.retailPercentage ?? 0 : result);
    if (!(retailPrice > 0 && retailPrice <= 9999999999.99)) throw new Error('Check wholesale price and retail percentage');
    return key === 'price'
      ? { price: result, salePrice: result, purchaseRate: result, supplierMargin: 0, retailPrice }
      : { retailPercentage: result, retailPrice };
  }
  return { [key]: result };
}
