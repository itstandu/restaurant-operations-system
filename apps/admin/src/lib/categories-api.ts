import api from './api-client';

/** Locale -> display name, e.g. { vi: "Đồ uống", en: "Drinks" } */
export type CategoryName = Record<string, string>;

export interface Category {
  id: string;
  tenantId: string;
  name: CategoryName;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export function getCategoryDisplayName(
  category: Category | { name?: Record<string, string> },
  locale: string,
): string {
  return category.name?.[locale] ?? '';
}

export interface CreateCategoryDto {
  name: CategoryName;
  displayOrder?: number;
}

export interface UpdateCategoryDto {
  name?: CategoryName;
  displayOrder?: number;
  isActive?: boolean;
}

export interface ReorderCategoriesDto {
  categories: Array<{ id: string; displayOrder: number }>;
}

export const categoriesApi = {
  getAll: async (): Promise<Category[]> => {
    return api.get<Category[]>('/categories');
  },

  getById: async (id: string): Promise<Category> => {
    return api.get<Category>(`/categories/${id}`);
  },

  create: async (data: CreateCategoryDto): Promise<Category> => {
    return api.post<Category>('/categories', data);
  },

  update: async (id: string, data: UpdateCategoryDto): Promise<Category> => {
    return api.patch<Category>(`/categories/${id}`, data);
  },

  reorder: async (data: ReorderCategoriesDto): Promise<Category[]> => {
    return api.patch<Category[]>('/categories/reorder', data);
  },

  delete: async (id: string): Promise<void> => {
    return api.delete<void>(`/categories/${id}`);
  },
};
