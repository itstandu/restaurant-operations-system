import type { PaginatedResponse } from '@/types';

import api from './api-client';

export type PaymentMethod = 'CASH' | 'CARD' | 'TRANSFER';

export interface Payment {
  id: string;
  tenantId: string;
  orderId: string;
  method: PaymentMethod;
  amount: number;
  note?: string | null;
  meta?: Record<string, unknown> | null;
  paidAt: string;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
  order?: {
    id: string;
    orderNumber: string;
    table?: { id: string; number: string } | null;
  };
}

export interface CreatePaymentDto {
  orderId: string;
  method: PaymentMethod;
  amount: number;
  note?: string;
  meta?: Record<string, unknown>;
}

export interface PaymentsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  method?: PaymentMethod;
  startDate?: string;
  endDate?: string;
}

export interface DailyPaymentSummary {
  date: string;
  paymentCount: number;
  totalAmount: number;
}

export const paymentsApi = {
  create: async (data: CreatePaymentDto): Promise<Payment> => {
    return api.post<Payment>('/payments', data);
  },

  getAll: async (
    params?: PaymentsQueryParams,
  ): Promise<PaginatedResponse<Payment>> => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.search) searchParams.set('search', params.search);
    if (params?.method) searchParams.set('method', params.method);
    if (params?.startDate) searchParams.set('startDate', params.startDate);
    if (params?.endDate) searchParams.set('endDate', params.endDate);

    const queryString = searchParams.toString();
    const url = queryString ? `/payments?${queryString}` : '/payments';
    return api.get<PaginatedResponse<Payment>>(url);
  },

  getDailySummary: async (date?: string): Promise<DailyPaymentSummary> => {
    const url = date
      ? `/payments/summary?date=${encodeURIComponent(date)}`
      : '/payments/summary';
    return api.get<DailyPaymentSummary>(url);
  },

  getByOrder: async (orderId: string): Promise<Payment[]> => {
    return api.get<Payment[]>(`/payments/orders/${orderId}`);
  },
};
