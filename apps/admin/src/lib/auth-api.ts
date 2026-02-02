import type { AuthUser, LoginResponse } from '@/types';

import api, { tokenManager } from './api-client';

export interface LoginCredentials {
  email: string;
  password: string;
}

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>('/auth/login', credentials);

    // Token is now set via HTTP-only cookie by server
    // Store tenantId from response (user belongs to one tenant)
    if (response.user?.tenantId) {
      tokenManager.setTenantId(response.user.tenantId);
    }

    return response;
  },

  logout: async (): Promise<void> => {
    try {
      // Call logout endpoint to clear HTTP-only cookie
      await api.post('/auth/logout');
    } finally {
      // Always clear local storage
      tokenManager.clearAll();
    }
  },

  getMe: async (): Promise<AuthUser> => {
    return api.get<AuthUser>('/auth/me');
  },

  // Check if user might be authenticated (has tenant selected)
  // Actual auth check is done by calling /auth/me
  hasTenant: (): boolean => {
    return tokenManager.hasTenant();
  },
};
