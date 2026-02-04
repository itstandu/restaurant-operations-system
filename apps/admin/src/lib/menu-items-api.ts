import type { PaginatedResponse } from '@/types';

import api from './api-client';

export type TranslationMap = Record<string, string>;

export interface MenuItem {
  id: string;
  tenantId: string;
  categoryId: string;
  name: TranslationMap;
  description?: TranslationMap | null;
  price: number;
  imageUrl?: string | null;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  category: {
    id: string;
    name: Record<string, string>;
  };
}

export function getMenuItemDisplayName(
  item: MenuItem | { name?: TranslationMap },
  locale: string,
): string {
  return item.name?.[locale] ?? '';
}

export function getMenuItemDescription(
  item: MenuItem | { description?: TranslationMap | null },
  locale: string,
): string {
  return item.description?.[locale] ?? '';
}

export interface CreateMenuItemDto {
  categoryId: string;
  name: TranslationMap;
  description?: TranslationMap;
  price: number;
  imageUrl?: string;
}

export interface UpdateMenuItemDto {
  categoryId?: string;
  name?: TranslationMap;
  description?: TranslationMap;
  price?: number;
  imageUrl?: string;
  isAvailable?: boolean;
}

export interface MenuItemsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  isAvailable?: boolean;
}

export const menuItemsApi = {
  getAll: async (
    params?: MenuItemsQueryParams,
  ): Promise<PaginatedResponse<MenuItem>> => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.search) searchParams.set('search', params.search);
    if (params?.categoryId) searchParams.set('categoryId', params.categoryId);
    if (params?.isAvailable !== undefined) {
      searchParams.set('isAvailable', String(params.isAvailable));
    }

    const queryString = searchParams.toString();
    const url = queryString ? `/menu-items?${queryString}` : '/menu-items';
    return api.get<PaginatedResponse<MenuItem>>(url);
  },

  getById: async (id: string): Promise<MenuItem> => {
    return api.get<MenuItem>(`/menu-items/${id}`);
  },

  create: async (data: CreateMenuItemDto): Promise<MenuItem> => {
    return api.post<MenuItem>('/menu-items', data);
  },

  update: async (id: string, data: UpdateMenuItemDto): Promise<MenuItem> => {
    return api.patch<MenuItem>(`/menu-items/${id}`, data);
  },

  delete: async (id: string): Promise<void> => {
    return api.delete<void>(`/menu-items/${id}`);
  },

  toggleAvailability: async (id: string): Promise<MenuItem> => {
    return api.patch<MenuItem>(`/menu-items/${id}/availability`);
  },
};
