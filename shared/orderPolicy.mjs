export const PROCESSING_FEE = 177

// Apply once after product discounts, outside the product GST calculation.
export function orderTotalWithFee(discountedSubtotal, fee = PROCESSING_FEE) {
  return (Math.round(discountedSubtotal * 100) + Math.round(fee * 100)) / 100
}

export const MIN_ORDER = 2000
export const minimumLabel = 'Minimum order value :- ₹' + MIN_ORDER.toLocaleString('en-IN')

export function checkCoupon(coupon, subtotal, now = new Date()) {
  if (!coupon) return { message: 'Coupon not found' }
  if (String(coupon.status).toLowerCase() !== 'active') return { message: 'Coupon is inactive' }
  const today = new Date(now.getTime() + 330 * 60000).toISOString().slice(0, 10)
  if (coupon.expiryDate && coupon.expiryDate < today) return { message: 'Coupon has expired' }
  const minPurchase = Math.max(MIN_ORDER, Number(coupon.minPurchase || 0))
  const maxUsage = coupon.maxUsage == null || coupon.maxUsage === '' ? null : Number(coupon.maxUsage)
  const usageCount = Number(coupon.usageCount ?? 0)
  const discountAmount = Number(coupon.discountAmount)
  const discountType = String(coupon.discountType).toLowerCase()
  if (!Number.isFinite(minPurchase) || !Number.isInteger(usageCount) || usageCount < 0 ||
      (maxUsage !== null && (!Number.isInteger(maxUsage) || maxUsage < 0)) ||
      !Number.isFinite(discountAmount) || discountAmount <= 0 ||
      !['percentage', 'flat'].includes(discountType) || (discountType === 'percentage' && discountAmount > 100)) {
    return { message: 'Coupon configuration is invalid' }
  }
  if (subtotal < minPurchase) return { message: 'Minimum purchase of ₹' + minPurchase.toLocaleString('en-IN') + ' is required', minPurchase }
  if (maxUsage !== null && usageCount >= maxUsage) return { message: 'Coupon usage limit has been reached' }
  const discount = Math.min(subtotal, discountType === 'percentage' ? Math.round(subtotal * discountAmount / 100) : discountAmount)
  return { valid: true, discount, minPurchase, maxUsage, usageCount, discountAmount, discountType }
}
