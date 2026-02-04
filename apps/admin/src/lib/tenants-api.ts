import type { Tenant } from '@/types';

import api from './api-client';

export function getTenantDisplayName(
  tenant: Tenant | { name?: Record<string, string> },
  locale: string,
): string {
  return tenant.name?.[locale] ?? '';
}

export interface UpdateTenantDto {
  name?: Record<string, string>;
  settings?: {
    timezone?: string;
    currency?: string;
    businessHours?: {
      open: string;
      close: string;
    };
  };
}

export const tenantsApi = {
  getAll: async (): Promise<Tenant[]> => {
    return api.get<Tenant[]>('/tenants');
  },

  getById: async (id: string): Promise<Tenant> => {
    return api.get<Tenant>(`/tenants/${id}`);
  },

  getBySlug: async (slug: string): Promise<Tenant> => {
    return api.get<Tenant>(`/tenants/by-slug/${slug}`);
  },

  update: async (id: string, data: UpdateTenantDto): Promise<Tenant> => {
    return api.patch<Tenant>(`/tenants/${id}`, data);
  },
};
