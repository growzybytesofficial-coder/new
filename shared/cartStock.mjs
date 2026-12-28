export function stockIssue(product, qty) {
  if (!product) return 'No longer available';
  const stock = Number(product.stock);
  if (stock === 0) return 'Out of stock';
  if (!Number.isSafeInteger(stock) || stock < 0 || [false, 0, '0', 'false'].includes(product.isActive)) return 'No longer available';
  if (!Number.isSafeInteger(qty) || qty < 1) return 'Invalid quantity';
  return qty > stock ? `Only ${stock.toLocaleString('en-IN')} in stock` : '';
}
