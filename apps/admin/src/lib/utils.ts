import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(price);
}

export function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Get elapsed time from a date string
 * @param dateStr ISO date string
 * @param format 'short' for compact (e.g. "5h 30p") or 'long' for full (e.g. "5 giờ trước")
 */
export function getElapsedTime(
  dateStr: string,
  format: 'short' | 'long' = 'long',
): string {
  const now = new Date();
  const created = new Date(dateStr);
  const diffMs = now.getTime() - created.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (format === 'short') {
    // Compact format for kitchen display
    if (diffMins < 1) {
      return '< 1 phút';
    }
    if (diffMins < 60) {
      return `${diffMins} phút`;
    }
    const diffHours = Math.floor(diffMins / 60);
    return `${diffHours}h ${diffMins % 60}p`;
  } else {
    // Long format for order list
    if (diffMins < 1) {
      return 'Vừa xong';
    }
    if (diffMins < 60) {
      return `${diffMins} phút trước`;
    }
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) {
      return `${diffHours} giờ trước`;
    }
    return `${Math.floor(diffHours / 24)} ngày trước`;
  }
}
