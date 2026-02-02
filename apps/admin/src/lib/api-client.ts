import axios, {
  type AxiosError,
  type AxiosRequestConfig,
  type AxiosResponse,
} from 'axios';

import type { ApiError } from '@/types';

declare const process: {
  env: Record<string, string | undefined>;
};

const API_BASE_URL =
  process.env['NEXT_PUBLIC_API_URL'] || 'http://localhost:8080';

// Create axios instance
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Required for HTTP-only cookies
});

// Storage keys (tenantId still needs localStorage, token is now in HTTP-only cookie)
const TENANT_ID_KEY = 'tenantId';

// Token/tenant management
export const tokenManager = {
  // Token is now stored in HTTP-only cookie, managed by server
  // These methods are kept for backward compatibility but don't store token
  getAccessToken: (): string | null => {
    // Token is in HTTP-only cookie, not accessible from JS
    return null;
  },
  setAccessToken: (): void => {
    // Token is set by server via HTTP-only cookie
    // This method is kept for backward compatibility
  },
  removeAccessToken: (): void => {
    // Token is cleared by server via logout endpoint
  },
  getTenantId: (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(TENANT_ID_KEY);
  },
  setTenantId: (tenantId: string): void => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(TENANT_ID_KEY, tenantId);
  },
  removeTenantId: (): void => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(TENANT_ID_KEY);
  },
  clearAll: (): void => {
    tokenManager.removeTenantId();
  },
  // Check if we have a tenant selected (auth check is done via /auth/me)
  hasTenant: (): boolean => {
    return !!tokenManager.getTenantId();
  },
};

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    // Token is automatically sent via HTTP-only cookie
    // Only need to add tenant header
    const tenantId = tokenManager.getTenantId();
    if (tenantId) {
      config.headers['x-tenant-id'] = tenantId;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError<ApiError>) => {
    if (error.response?.status === 401) {
      // Don't redirect if this is the login endpoint
      const isLoginRequest = error.config?.url?.endsWith('/auth/login');
      if (!isLoginRequest) {
        // Clear local storage and redirect to login
        tokenManager.clearAll();
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  },
);

// Generic request helper
export async function apiRequest<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.request<T>(config);
  return response.data;
}

// HTTP method helpers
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
