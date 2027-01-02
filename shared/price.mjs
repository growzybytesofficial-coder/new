// Calculate in paise and basis points so half-paise values round consistently.
export function applyPricePercentage(price, percentage) {
  const paise = Math.round(price * 100);
  const basisPoints = Math.round(percentage * 100);
  return Math.round(paise * (10000 + basisPoints) / 10000) / 100;
}

const rupees = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const withPaise = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatPriceAmount(value) {
  const amount = Number(value);
  return (Number.isInteger(amount) ? rupees : withPaise).format(amount);
}

export function priceLine(basePrice, quantity, tier) {
  const base = Math.max(0, Math.round(Number(basePrice) * 100) || 0);
  const value = Math.max(0, Number(tier?.value) || 0);
  const hasProductCashback = tier?.type === 'cashback';
  const cashback = hasProductCashback ? Math.min(base, Math.round(value * 100)) : 0;
  const unitPrice = tier?.type === 'discount'
    ? applyPricePercentage(base / 100, -Math.min(value, 100))
    : (base - cashback) / 100;
  return {
    tier, hasProductCashback, unitPrice,
    basePrice: base / 100,
    cashbackPerUnit: cashback / 100,
    instantCashback: cashback * quantity / 100,
    grossAmount: base * quantity / 100,
    lineTotal: Math.round(unitPrice * 100) * quantity / 100,
  };
}

// Allocate rounded totals cumulatively so line amounts add up to the bill.
export function allocateOrderAmounts(items, discount, tax) {
  const subtotal = items.reduce((sum, item) => sum + Math.round(item.lineTotal * 100), 0);
  let running = 0, allocatedDiscount = 0, allocatedTax = 0;
  return items.map(item => {
    const amount = Math.round(item.lineTotal * 100);
    running += amount;
    const nextDiscount = Math.round(Math.round(discount * 100) * running / (subtotal || 1));
    const nextTax = Math.round(Math.round(tax * 100) * (running - nextDiscount) /
      (subtotal - Math.round(discount * 100) || 1));
    const couponDiscount = nextDiscount - allocatedDiscount;
    const gstAmount = nextTax - allocatedTax;
    allocatedDiscount = nextDiscount;
    allocatedTax = nextTax;
    return { ...item, couponDiscount: couponDiscount / 100, gstAmount: gstAmount / 100,
      taxableAmount: (amount - couponDiscount) / 100,
      totalWithTax: (amount - couponDiscount + gstAmount) / 100 };
  });
}

export const getWholesalePrice = (product) => {
  const purchaseRate = Number(product.purchaseRate ?? product.purchase_rate);
  const supplierMargin = Number(product.supplierMargin ?? product.supplier_margin);
  if (Number.isFinite(purchaseRate) && purchaseRate > 0 && Number.isFinite(supplierMargin)) {
    const calculatedSalePrice = applyPricePercentage(purchaseRate, supplierMargin);
    if (calculatedSalePrice > 0) return calculatedSalePrice;
  }

  const salePrice = Number(product.salePrice ?? product.sale_price);
  if (Number.isFinite(salePrice) && salePrice > 0) return salePrice;

  const price = Number(product.price);
  return Number.isFinite(price) ? price : 0;
};
