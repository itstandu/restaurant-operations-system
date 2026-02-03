import type { OrderItemStatus, OrderStatus } from './orders-api';

export const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING:
    'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  CONFIRMED: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  PREPARING:
    'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
  READY: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  COMPLETED: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300',
  PAID: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300',
  CANCELLED: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

export const ITEM_STATUS_COLORS: Record<OrderItemStatus, string> = {
  PENDING:
    'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300 border-yellow-300',
  PREPARING:
    'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300 border-orange-300',
  READY:
    'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 border-green-300',
  SERVED:
    'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300 border-gray-300',
};

export function getOrderStatusLabel(
  status: OrderStatus,
  t: (key: string) => string,
): string {
  const statusKeyMap: Record<OrderStatus, string> = {
    PENDING: 'statusPending',
    CONFIRMED: 'statusConfirmed',
    PREPARING: 'statusPreparing',
    READY: 'statusReady',
    COMPLETED: 'statusCompleted',
    PAID: 'statusPaid',
    CANCELLED: 'statusCancelled',
  };
  return t(statusKeyMap[status]);
}

export function getOrderItemStatusLabel(
  status: OrderItemStatus,
  t: (key: string) => string,
): string {
  const statusKeyMap: Record<OrderItemStatus, string> = {
    PENDING: 'itemStatusPending',
    PREPARING: 'itemStatusPreparing',
    READY: 'itemStatusReady',
    SERVED: 'itemStatusServed',
  };
  return t(statusKeyMap[status]);
}
