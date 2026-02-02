import type { PaginatedResponse } from '@/types';

import api from './api-client';
import type { Order, OrderItemStatus, OrderStatus } from './orders-api';

export interface KitchenOrdersQueryParams {
  page?: number;
  limit?: number;
  status?: OrderStatus[];
}

export interface KitchenStatistics {
  orders: {
    confirmed: number;
    preparing: number;
    ready: number;
    total: number;
  };
  items: {
    pending: number;
    preparing: number;
    ready: number;
  };
}

export interface UpdateItemStatusDto {
  status: OrderItemStatus;
  note?: string;
}

export const kitchenApi = {
  // Kitchen orders
  getOrders: async (
    params?: KitchenOrdersQueryParams,
  ): Promise<PaginatedResponse<Order>> => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.status && params.status.length > 0) {
      params.status.forEach((s) => searchParams.append('status', s));
    }

    const queryString = searchParams.toString();
    const url = queryString
      ? `/kitchen/orders?${queryString}`
      : '/kitchen/orders';
    return api.get<PaginatedResponse<Order>>(url);
  },

  // Reserved for future detailed order view in kitchen display
  // Currently not needed as order details are shown inline in the list
  getOrder: async (id: string): Promise<Order> => {
    return api.get<Order>(`/kitchen/orders/${id}`);
  },

  // Item status updates
  updateItemStatus: async (
    orderId: string,
    itemId: string,
    data: UpdateItemStatusDto,
  ): Promise<Order> => {
    return api.patch<Order>(
      `/kitchen/orders/${orderId}/items/${itemId}/status`,
      data,
    );
  },

  batchUpdateItemStatus: async (
    orderId: string,
    data: { itemIds: string[]; status: OrderItemStatus },
  ): Promise<Order> => {
    return api.patch<Order>(
      `/kitchen/orders/${orderId}/items/batch-status`,
      data,
    );
  },

  // Statistics
  getStatistics: async (): Promise<KitchenStatistics> => {
    return api.get<KitchenStatistics>('/kitchen/statistics');
  },
};
