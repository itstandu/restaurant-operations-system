import type { AuthUser, LoginResponse } from '@/types';

import api from './api-client';
import { sessionStore } from './session-store';

export interface LoginCredentials {
  email: string;
  password: string;
}

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
    return api.post<LoginResponse>('/auth/login', credentials);
  },

  logout: async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
    } finally {
      sessionStore.clearSession();
    }
  },

  getSession: async (): Promise<AuthUser> => {
    return api.get<AuthUser>('/auth/session');
  },

  hasTenant: (): boolean => sessionStore.hasTenant(),
};
