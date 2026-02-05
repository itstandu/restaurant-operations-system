import type { PaginatedResponse } from '@/types';

import api from './api-client';

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY'
  | 'COMPLETED'
  | 'PAID'
  | 'CANCELLED';

export type OrderItemStatus = 'PENDING' | 'PREPARING' | 'READY' | 'SERVED';

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  status: OrderItemStatus;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  note?: string | null;
  menuItemName: string;
  menuItemImage?: string | null;
  createdAt: string;
  updatedAt: string;
  preparedAt?: string | null;
  readyAt?: string | null;
  servedAt?: string | null;
  menuItem: {
    id: string;
    name: string;
    imageUrl?: string | null;
  };
}

export interface Order {
  id: string;
  tenantId: string;
  tableId?: string | null;
  orderNumber: string;
  status: OrderStatus;
  customerName?: string | null;
  note?: string | null;
  subtotal: number;
  tax: number;
  total: number;
  createdAt: string;
  updatedAt: string;
  confirmedAt?: string | null;
  completedAt?: string | null;
  paidAt?: string | null;
  cancelledAt?: string | null;
  scheduledFor?: string | null;
  items: OrderItem[];
  table?: {
    id: string;
    number: string;
    capacity: number;
  } | null;
  statusHistory?: OrderStatusHistory[];
}

export interface OrderStatusHistory {
  id: string;
  orderId: string;
  fromStatus?: OrderStatus | null;
  toStatus: OrderStatus;
  changedBy?: string | null;
  note?: string | null;
  createdAt: string;
}

export interface CreateOrderItemDto {
  menuItemId: string;
  quantity: number;
  note?: string;
}

export interface CreateOrderDto {
  tableId?: string;
  customerName?: string;
  note?: string;
  items: CreateOrderItemDto[];
  locale?: string;
  scheduledFor?: string;
}

export interface UpdateOrderDto {
  tableId?: string;
  customerName?: string;
  note?: string;
}

export interface AddOrderItemDto {
  menuItemId: string;
  quantity: number;
  note?: string;
  locale?: string;
}

export interface UpdateOrderItemDto {
  quantity?: number;
  note?: string;
}

export interface OrdersQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: OrderStatus;
  tableId?: string;
  startDate?: string;
  endDate?: string;
  scheduledStartDate?: string;
  scheduledEndDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface OrderStatistics {
  totalOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  preparingOrders: number;
  readyOrders: number;
  completedOrders: number;
  todayOrders: number;
  todayRevenue: number;
}

export interface OrderTransitions {
  currentStatus: OrderStatus;
  availableTransitions: OrderStatus[];
}

export const ordersApi = {
  getAll: async (
    params?: OrdersQueryParams,
  ): Promise<PaginatedResponse<Order>> => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.search) searchParams.set('search', params.search);
    if (params?.status) searchParams.set('status', params.status);
    if (params?.tableId) searchParams.set('tableId', params.tableId);
    if (params?.startDate) searchParams.set('startDate', params.startDate);
    if (params?.endDate) searchParams.set('endDate', params.endDate);

    const queryString = searchParams.toString();
    const url = queryString ? `/orders?${queryString}` : '/orders';
    return api.get<PaginatedResponse<Order>>(url);
  },

  getHistoryList: async (
    params?: OrdersQueryParams,
  ): Promise<PaginatedResponse<Order>> => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.search) searchParams.set('search', params.search);
    if (params?.status) searchParams.set('status', params.status);
    if (params?.tableId) searchParams.set('tableId', params.tableId);
    if (params?.startDate) searchParams.set('startDate', params.startDate);
    if (params?.endDate) searchParams.set('endDate', params.endDate);

    const queryString = searchParams.toString();
    const url = queryString
      ? `/orders/history?${queryString}`
      : '/orders/history';
    return api.get<PaginatedResponse<Order>>(url);
  },

  getById: async (id: string): Promise<Order> => {
    return api.get<Order>(`/orders/${id}`);
  },

  create: async (data: CreateOrderDto): Promise<Order> => {
    return api.post<Order>('/orders', data);
  },

  update: async (id: string, data: UpdateOrderDto): Promise<Order> => {
    return api.patch<Order>(`/orders/${id}`, data);
  },

  addItem: async (orderId: string, data: AddOrderItemDto): Promise<Order> => {
    return api.post<Order>(`/orders/${orderId}/items`, data);
  },

  updateItem: async (
    orderId: string,
    itemId: string,
    data: UpdateOrderItemDto,
  ): Promise<Order> => {
    return api.patch<Order>(`/orders/${orderId}/items/${itemId}`, data);
  },

  removeItem: async (orderId: string, itemId: string): Promise<Order> => {
    return api.delete<Order>(`/orders/${orderId}/items/${itemId}`);
  },

  confirm: async (id: string): Promise<Order> => {
    return api.patch<Order>(`/orders/${id}/confirm`);
  },

  cancel: async (id: string, reason?: string): Promise<Order> => {
    return api.patch<Order>(`/orders/${id}/cancel`, { reason });
  },

  startPreparing: async (id: string): Promise<Order> => {
    return api.patch<Order>(`/orders/${id}/start-preparing`);
  },

  markReady: async (id: string): Promise<Order> => {
    return api.patch<Order>(`/orders/${id}/mark-ready`);
  },

  complete: async (id: string): Promise<Order> => {
    return api.patch<Order>(`/orders/${id}/complete`);
  },

  markPaid: async (id: string): Promise<Order> => {
    return api.patch<Order>(`/orders/${id}/mark-paid`);
  },

  getHistory: async (id: string): Promise<OrderStatusHistory[]> => {
    return api.get<OrderStatusHistory[]>(`/orders/${id}/history`);
  },

  getAvailableTransitions: async (id: string): Promise<OrderTransitions> => {
    return api.get<OrderTransitions>(`/orders/${id}/available-transitions`);
  },

  getStatistics: async (): Promise<OrderStatistics> => {
    return api.get<OrderStatistics>('/orders/statistics');
  },

  search: async (
    params: OrdersQueryParams,
  ): Promise<PaginatedResponse<Order>> => {
    const searchParams = new URLSearchParams();
    if (params.page) searchParams.set('page', String(params.page));
    if (params.limit) searchParams.set('limit', String(params.limit));
    if (params.search) searchParams.set('search', params.search);
    if (params.status) searchParams.set('status', params.status);
    if (params.tableId) searchParams.set('tableId', params.tableId);
    if (params.startDate) searchParams.set('startDate', params.startDate);
    if (params.endDate) searchParams.set('endDate', params.endDate);
    if (params.scheduledStartDate) {
      searchParams.set('scheduledStartDate', params.scheduledStartDate);
    }
    if (params.scheduledEndDate) {
      searchParams.set('scheduledEndDate', params.scheduledEndDate);
    }
    if (params.sortBy) searchParams.set('sortBy', params.sortBy);
    if (params.sortOrder) searchParams.set('sortOrder', params.sortOrder);

    return api.post<PaginatedResponse<Order>>('/orders/search', params);
  },

  modify: async (
    id: string,
    data: { customerName?: string; note?: string },
  ): Promise<Order> => {
    return api.patch<Order>(`/orders/${id}/modify`, data);
  },
};
