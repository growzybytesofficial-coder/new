const statusNames = new Map([
  ['pending', 'Pending'],
  ['processing', 'Processing'],
  ['shipped', 'Shipped'],
  ['delivered', 'Delivered'],
  ['cancelled', 'Cancelled'],
  ['returned', 'Returned'],
]);

const statusAliases = new Map([
  ['readytodispatch', 'Processing'],
  ['readydispatch', 'Processing'],
  ['dispatch', 'Shipped'],
  ['dispatched', 'Shipped'],
  ['intransit', 'Shipped'],
  ['complete', 'Delivered'],
  ['completed', 'Delivered'],
  ['canceled', 'Cancelled'],
]);

export const normalizeOrderImportStatus = (value) => {
  const key = String(value ?? '').trim().toLowerCase().replace(/[\s_-]+/g, '');
  return statusNames.get(key) || statusAliases.get(key) || null;
};
