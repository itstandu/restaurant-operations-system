/**
 * Shared utility functions for promotions
 */

export interface PromotionFormData {
  discountType: 'PERCENTAGE' | 'FIXED' | 'BOGO';
  discountValue: string;
  minOrderAmount: string;
  maxDiscountAmount: string;
}

export interface PreviewResult {
  discount: number;
  final: number;
}

/**
 * Calculate discount preview based on subtotal and promotion settings
 */
export function calculateDiscountPreview(
  subtotal: number,
  formData: PromotionFormData,
): PreviewResult | null {
  if (Number.isNaN(subtotal) || subtotal <= 0) return null;

  const value = parseFloat(formData.discountValue);
  const minOrder = formData.minOrderAmount
    ? parseFloat(formData.minOrderAmount)
    : 0;
  const maxDiscount = formData.maxDiscountAmount
    ? parseFloat(formData.maxDiscountAmount)
    : null;

  if (Number.isNaN(value) || value < 0) return null;

  if (minOrder > 0 && subtotal < minOrder) {
    return { discount: 0, final: subtotal };
  }

  let discount = 0;
  if (formData.discountType === 'PERCENTAGE') {
    discount = (subtotal * value) / 100;
    if (maxDiscount != null) discount = Math.min(discount, maxDiscount);
  } else if (formData.discountType === 'FIXED') {
    discount = Math.min(value, subtotal);
  } else {
    return null;
  }

  return { discount, final: Math.max(0, subtotal - discount) };
}

/**
 * Format date for datetime-local input in UTC timezone
 */
export function formatDateForInput(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  const hours = String(date.getUTCHours()).padStart(2, '0');
  const minutes = String(date.getUTCMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}
