import type { AuthUser, LoginResponse } from '@/types';

import api, { tokenManager } from './api-client';

export interface LoginCredentials {
  email: string;
  password: string;
  tenantId: string;
}

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>('/auth/login', credentials);

    // Store tokens
    tokenManager.setAccessToken(response.accessToken);
    tokenManager.setTenantId(credentials.tenantId);

    return response;
  },

  logout: (): void => {
    tokenManager.clearAll();
  },

  getMe: async (): Promise<AuthUser> => {
    return api.get<AuthUser>('/auth/me');
  },

  isAuthenticated: (): boolean => {
    return !!tokenManager.getAccessToken();
  },
};
