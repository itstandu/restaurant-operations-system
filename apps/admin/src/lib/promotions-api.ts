import { apiClient } from './api-client';

export interface Promotion {
  id: string;
  tenantId: string;
  code: string;
  name: { vi: string; en: string };
  description?: { vi: string; en: string };
  discountType: 'PERCENTAGE' | 'FIXED' | 'BOGO';
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  applicableItems: string[];
  startDate: string;
  endDate: string;
  usageLimit?: number;
  usageCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePromotionDto {
  code: string;
  name: { vi: string; en: string };
  description?: { vi: string; en: string };
  discountType: 'PERCENTAGE' | 'FIXED' | 'BOGO';
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  applicableItems?: string[];
  startDate: string;
  endDate: string;
  usageLimit?: number;
  isActive?: boolean;
}

export interface ApplyPromotionDto {
  code: string;
  items: Array<{
    menuItemId: string;
    quantity: number;
    unitPrice: number;
  }>;
  subtotal: number;
}

export interface PromotionResult {
  valid: boolean;
  discountAmount: number;
  message?: string;
  promotion?: {
    id: string;
    code: string;
    name: any;
    discountType: string;
  };
}

export const promotionsApi = {
  getAll: async (filters?: {
    isActive?: boolean;
    search?: string;
  }): Promise<Promotion[]> => {
    const params = new URLSearchParams();
    if (filters?.isActive !== undefined) {
      params.append('isActive', filters.isActive.toString());
    }
    if (filters?.search) {
      params.append('search', filters.search);
    }
    const url = params.toString()
      ? `/promotions?${params.toString()}`
      : '/promotions';
    const response = await apiClient.get<Promotion[]>(url);
    return response.data;
  },

  getById: async (id: string): Promise<Promotion> => {
    const response = await apiClient.get<Promotion>(`/promotions/${id}`);
    return response.data;
  },

  getByCode: async (code: string): Promise<Promotion> => {
    const response = await apiClient.get<Promotion>(`/promotions/code/${code}`);
    return response.data;
  },

  create: async (data: CreatePromotionDto): Promise<Promotion> => {
    const response = await apiClient.post<Promotion>('/promotions', data);
    return response.data;
  },

  update: async (
    id: string,
    data: Partial<CreatePromotionDto>,
  ): Promise<Promotion> => {
    const response = await apiClient.patch<Promotion>(
      `/promotions/${id}`,
      data,
    );
    return response.data;
  },

  delete: async (id: string): Promise<Promotion> => {
    const response = await apiClient.delete<Promotion>(`/promotions/${id}`);
    return response.data;
  },

  apply: async (data: ApplyPromotionDto): Promise<PromotionResult> => {
    const response = await apiClient.post<PromotionResult>(
      '/promotions/apply',
      data,
    );
    return response.data;
  },
};
