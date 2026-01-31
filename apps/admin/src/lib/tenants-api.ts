import type { Tenant } from '@/types';

import api from './api-client';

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
};
