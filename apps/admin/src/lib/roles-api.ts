import type { Permission, Role } from '@/types';

import api from './api-client';

export interface CreateRoleDto {
  name: string;
  description?: string;
  permissionIds?: string[];
}

export interface UpdateRoleDto {
  name?: string;
  description?: string;
  permissionIds?: string[];
}

export const rolesApi = {
  getAll: async (): Promise<Role[]> => {
    return api.get<Role[]>('/roles');
  },

  getById: async (id: string): Promise<Role> => {
    return api.get<Role>(`/roles/${id}`);
  },

  create: async (data: CreateRoleDto): Promise<Role> => {
    return api.post<Role>('/roles', data);
  },

  update: async (id: string, data: UpdateRoleDto): Promise<Role> => {
    return api.patch<Role>(`/roles/${id}`, data);
  },

  delete: async (id: string): Promise<void> => {
    return api.delete<void>(`/roles/${id}`);
  },
};

export const permissionsApi = {
  getAll: async (): Promise<Permission[]> => {
    return api.get<Permission[]>('/permissions');
  },
};
