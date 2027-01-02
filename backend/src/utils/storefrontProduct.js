import { applyPricePercentage, getWholesalePrice } from '../../../shared/price.mjs';
export { getWholesalePrice };
export const toStorefrontProduct = (product, showWholesalePrice = false) => {
  const wholesalePrice = getWholesalePrice(product);
  const configuredRetailPrice = Number(product.retailPrice ?? product.retail_price);
  const hasRetailPercentage = product.retailPercentage !== undefined && product.retailPercentage !== null ||
    product.retail_percentage !== undefined && product.retail_percentage !== null;
  const retailPercentage = Number(product.retailPercentage ?? product.retail_percentage);
  const calculatedRetailPrice = hasRetailPercentage && Number.isFinite(wholesalePrice) && wholesalePrice > 0 &&
    Number.isFinite(retailPercentage)
    ? applyPricePercentage(wholesalePrice, retailPercentage)
    : NaN;
  const retailPrice = Number.isFinite(calculatedRetailPrice) && calculatedRetailPrice > 0
    ? calculatedRetailPrice
    : Number.isFinite(configuredRetailPrice) && configuredRetailPrice > 0
      ? configuredRetailPrice
      : wholesalePrice;
  const publicProduct = { ...product };
  [
    'purchaseRate',
    'supplierMargin',
    'retailPercentage',
    'salePrice',
    'retailPrice',
    'purchase_rate',
    'supplier_margin',
    'retail_percentage',
    'sale_price',
    'retail_price',
  ].forEach((field) => delete publicProduct[field]);

  return {
    ...publicProduct,
    price: showWholesalePrice ? wholesalePrice : retailPrice,
    retailPrice,
  };
};
