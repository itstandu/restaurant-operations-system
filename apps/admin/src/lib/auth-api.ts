import type { AuthUser, LoginResponse } from '@/types';

import api, { tokenManager } from './api-client';

export interface LoginCredentials {
  email: string;
  password: string;
}

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>('/auth/login', credentials);
    if (response.user?.tenantId) {
      tokenManager.setTenantId(response.user.tenantId);
    }
    return response;
  },

  logout: async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
    } finally {
      tokenManager.clearAll();
    }
  },

  getMe: async (): Promise<AuthUser> => {
    return api.get<AuthUser>('/auth/me');
  },

  hasTenant: (): boolean => tokenManager.hasTenant(),
};
