import axios, {
  type AxiosError,
  type AxiosRequestConfig,
  type AxiosResponse,
} from 'axios';

import type { ApiError } from '@/types';

declare const process: {
  env: { NEXT_PUBLIC_API_URL?: string };
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

const TENANT_ID_KEY = 'tenantId';

export const tokenManager = {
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
  hasTenant: (): boolean => {
    return !!tokenManager.getTenantId();
  },
};

apiClient.interceptors.request.use(
  (config) => {
    const tenantId = tokenManager.getTenantId();
    if (tenantId) {
      config.headers['x-tenant-id'] = tenantId;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError<ApiError>) => {
    if (error.response?.status === 401) {
      const isLoginRequest = error.config?.url?.endsWith('/auth/login');
      if (!isLoginRequest) {
        tokenManager.clearAll();
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  },
);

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
