import type { AuthUser, LoginResponse } from '@/types';

import api from './api-client';
import { sessionStore } from './session-store';

export interface LoginCredentials {
  email: string;
  password: string;
}

let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>('/auth/login', credentials);
    sessionStore.setAccessToken(response.accessToken);
    return response;
  },

  logout: async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
    } finally {
      sessionStore.clearSession();
    }
  },

  getSession: async (): Promise<{
    accessToken: string;
    expiresAt: string;
    user: AuthUser;
  }> => {
    return api.post<{
      accessToken: string;
      expiresAt: string;
      user: AuthUser;
    }>('/auth/session', undefined, {
      _skipAuthRetry: true,
    } as Parameters<typeof api.post>[2]);
  },

  refreshAccessToken: async (): Promise<string | null> => {
    if (isRefreshing && refreshPromise) {
      return refreshPromise;
    }
    isRefreshing = true;
    refreshPromise = authApi
      .getSession()
      .then((response) => {
        sessionStore.setAccessToken(response.accessToken);
        const userWithExpiry = {
          ...response.user,
          expiresAt: response.expiresAt,
        };
        sessionStore.setSession(userWithExpiry);
        return response.accessToken;
      })
      .catch(() => {
        sessionStore.clearSession();
        return null;
      })
      .finally(() => {
        isRefreshing = false;
        refreshPromise = null;
      });
    return refreshPromise;
  },

  hasTenant: (): boolean => sessionStore.hasTenant(),
};
