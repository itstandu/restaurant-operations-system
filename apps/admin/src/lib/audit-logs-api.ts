import api from './api-client';

export interface AuditLogEntry {
  id: string;
  tenantId: string;
  userId: string | null;
  action: string;
  resource: string;
  resourceId: string | null;
  oldData: Record<string, unknown> | null;
  newData: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

export interface AuditLogPaginatedResult {
  data: AuditLogEntry[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface AuditLogQueryParams {
  page?: number;
  limit?: number;
  action?: string;
  resource?: string;
  userId?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export const auditLogsApi = {
  getAll: (params?: AuditLogQueryParams): Promise<AuditLogPaginatedResult> => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.action) searchParams.set('action', params.action);
    if (params?.resource) searchParams.set('resource', params.resource);
    if (params?.userId) searchParams.set('userId', params.userId);
    if (params?.search) searchParams.set('search', params.search);
    if (params?.startDate) searchParams.set('startDate', params.startDate);
    if (params?.endDate) searchParams.set('endDate', params.endDate);

    const qs = searchParams.toString();
    return api.get<AuditLogPaginatedResult>(`/audit-logs${qs ? `?${qs}` : ''}`);
  },

  getActions: (): Promise<string[]> => {
    return api.get<string[]>('/audit-logs/actions');
  },

  getResources: (): Promise<string[]> => {
    return api.get<string[]>('/audit-logs/resources');
  },
};
