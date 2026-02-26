import axios, {
  type AxiosError,
  type AxiosRequestConfig,
  type AxiosResponse,
} from 'axios';

import type { ApiErrorResponse } from '@/types/api';

import { sessionStore } from './session-store';

const API_BASE_URL = '/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor: Add auth token and tenant ID
apiClient.interceptors.request.use(
  (config) => {
    const token = sessionStore.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const tenantId = sessionStore.getTenantId();
    if (tenantId) {
      config.headers['x-tenant-id'] = tenantId;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor: Handle 401 and transform errors
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config;

    // Handle 401 Unauthorized
    if (error.response?.status === 401 && originalRequest) {
      const url = originalRequest.url ?? '';
      const isLoginRequest = url.endsWith('/auth/login');
      const isSessionRequest = url.endsWith('/auth/session');

      // Don't retry auth endpoints
      if (isLoginRequest || isSessionRequest) {
        sessionStore.clearSession();
        if (isSessionRequest && typeof window !== 'undefined') {
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }

      // Try to refresh token
      try {
        const { authApi } = await import('./auth-api');
        const newToken = await authApi.refreshAccessToken();
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return apiClient(originalRequest);
        }
      } catch {
        sessionStore.clearSession();
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(error);
  },
);

/**
 * Helper to extract error messageKey from API error response
 */
export function getErrorMessageKey(error: unknown): {
  messageKey: string;
  metadata?: Record<string, any>;
} {
  if (axios.isAxiosError(error)) {
    const apiError = error.response?.data as ApiErrorResponse | undefined;
    if (apiError?.messageKey) {
      return {
        messageKey: apiError.messageKey,
        metadata: apiError.metadata,
      };
    }
    // Fallback to generic error
    return { messageKey: 'COMMON.ERROR' };
  }
  return { messageKey: 'COMMON.ERROR' };
}

export async function apiRequest<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.request<T>(config);
  return response.data;
}

export const api = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    apiRequest<T>({ ...config, method: 'GET', url }),

  post: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    apiRequest<T>({ ...config, method: 'POST', url, data }),

  put: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    apiRequest<T>({ ...config, method: 'PUT', url, data }),

  patch: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    apiRequest<T>({ ...config, method: 'PATCH', url, data }),

  delete: <T>(url: string, config?: AxiosRequestConfig) =>
    apiRequest<T>({ ...config, method: 'DELETE', url }),
};

export default api;
