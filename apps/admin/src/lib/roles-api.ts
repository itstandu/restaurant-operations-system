import type { Permission, Role } from '@/types';

import api from './api-client';

export function getRoleDisplayName(
  role: Role | { name?: Record<string, string> },
  locale: string,
): string {
  return role.name?.[locale] ?? '';
}

export function getRoleDescription(
  role: Role | { description?: Record<string, string> | null },
  locale: string,
): string {
  return role.description?.[locale] ?? '';
}

export interface CreateRoleDto {
  name: Record<string, string>;
  description?: Record<string, string>;
  permissionIds?: string[];
}

export interface UpdateRoleDto {
  name?: Record<string, string>;
  description?: Record<string, string>;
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

  duplicate: async (id: string): Promise<Role> => {
    return api.post<Role>(`/roles/${id}/duplicate`, {});
  },

  getStatistics: async (
    id: string,
  ): Promise<{
    roleId: string;
    roleName: Record<string, string>;
    userCount: number;
    permissionCount: number;
    isSystemRole: boolean;
    createdAt: string;
  }> => {
    return api.get(`/roles/${id}/statistics`);
  },
};

export const permissionsApi = {
  getAll: async (): Promise<Permission[]> => {
    return api.get<Permission[]>('/permissions');
  },
};
