export function normalizeProductSearch(value) {
  return String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/(\d)\s*volts?\b/g, '$1v')
    .replace(/[\s()\u200b-\u200d]+/g, '');
}

export function matchesProduct(product, query) {
  return [product.name, product.sku, product.short, ...(product.categories || [product.category])]
    .some(field => normalizeProductSearch(field).includes(query));
}
