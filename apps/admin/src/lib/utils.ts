import { type ClassValue, clsx } from 'clsx';
import dayjs from 'dayjs';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(
  price: number,
  options?: { maximumFractionDigits?: number },
) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    ...(options?.maximumFractionDigits !== undefined && {
      maximumFractionDigits: options.maximumFractionDigits,
    }),
  }).format(price);
}

export function formatDate(dateStr: string) {
  return dayjs(dateStr).format('DD/MM/YYYY HH:mm');
}

export function getElapsedTime(
  dateStr: string,
  format: 'short' | 'long' = 'long',
): string {
  const diffMs = dayjs().valueOf() - dayjs(dateStr).valueOf();
  const diffMins = Math.floor(diffMs / 60000);

  if (format === 'short') {
    if (diffMins < 1) {
      return '< 1 phút';
    }
    if (diffMins < 60) {
      return `${diffMins} phút`;
    }
    const diffHours = Math.floor(diffMins / 60);
    return `${diffHours}h ${diffMins % 60}p`;
  } else {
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

export function formatUptime(seconds: number | undefined): string {
  const s =
    typeof seconds === 'number' && Number.isFinite(seconds) && seconds >= 0
      ? seconds
      : 0;
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  return `${days}d ${hours}h ${minutes}m`;
}

export function formatBytes(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function formatChartTime(iso: string): string {
  return dayjs(iso).format('DD/MM HH:mm');
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('vi-VN').format(value);
}
