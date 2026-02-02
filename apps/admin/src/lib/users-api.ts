import type { PaginatedResponse, User } from '@/types';

import api from './api-client';

export interface CreateUserDto {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  roleIds?: string[];
}

export interface UpdateUserDto {
  password?: string;
  firstName?: string;
  lastName?: string;
  isActive?: boolean;
  roleIds?: string[];
}

export interface UsersQueryParams {
  page?: number;
  limit?: number;
  search?: string;
}

export const usersApi = {
  getAll: async (
    params?: UsersQueryParams,
  ): Promise<PaginatedResponse<User>> => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.search) searchParams.set('search', params.search);

    const queryString = searchParams.toString();
    const url = queryString ? `/users?${queryString}` : '/users';
    return api.get<PaginatedResponse<User>>(url);
  },

  getById: async (id: string): Promise<User> => {
    return api.get<User>(`/users/${id}`);
  },

  create: async (data: CreateUserDto): Promise<User> => {
    return api.post<User>('/users', data);
  },

  update: async (id: string, data: UpdateUserDto): Promise<User> => {
    return api.patch<User>(`/users/${id}`, data);
  },

  delete: async (id: string): Promise<void> => {
    return api.delete<void>(`/users/${id}`);
  },

  toggleStatus: async (id: string, isActive: boolean): Promise<User> => {
    return api.patch<User>(`/users/${id}`, { isActive });
  },
};
