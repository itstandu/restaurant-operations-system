import api from './api-client';

export interface Category {
  id: string;
  tenantId: string;
  name: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface CreateCategoryDto {
  name: string;
  displayOrder?: number;
}

export interface UpdateCategoryDto {
  name?: string;
  displayOrder?: number;
  isActive?: boolean;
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

  delete: async (id: string): Promise<void> => {
    return api.delete<void>(`/categories/${id}`);
  },
};
