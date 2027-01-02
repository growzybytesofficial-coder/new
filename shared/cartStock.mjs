export function hasOutOfStockBadge(product) {
  return /^(out[\s_-]*of[\s_-]*stock|sold[\s_-]*out)$/i.test(String(product.badge ?? '').trim());
}

export function isProductOutOfStock(product) {
  return Boolean(product) && (Number(product.stock) <= 0 || hasOutOfStockBadge(product));
}

export function stockIssue(product, qty) {
  if (!product) return 'No longer available';
  const stock = Number(product.stock);
  if (isProductOutOfStock(product)) return 'Out of stock';
  if (!Number.isSafeInteger(stock) || stock < 0 || [false, 0, '0', 'false'].includes(product.isActive)) return 'No longer available';
  if (!Number.isSafeInteger(qty) || qty < 1) return 'Invalid quantity';
  return qty > stock ? `Only ${stock.toLocaleString('en-IN')} in stock` : '';
}
