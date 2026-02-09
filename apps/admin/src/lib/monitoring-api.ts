import api from './api-client';

export interface SystemStatus {
  api: {
    status: string;
    uptime: number;
    pid: number;
    nodeVersion: string;
    platform: string;
  };
  database: { status: string; responseTime: number };
  memory: {
    heapUsed: number;
    heapTotal: number;
    rss: number;
    external: number;
  };
  websockets?: {
    connections: number;
  };
  redis?: {
    status: 'up' | 'down';
  };
}

export interface ApiMetrics {
  totalRequests: number;
  averageResponseTime: number;
  errorRate: number;
  activeConnections: number;
  timeSeries: Array<{
    timestamp: string;
    requests: number;
    responseTime: number;
    errors: number;
  }>;
}

export interface ActiveUsersData {
  count: number;
}

export const monitoringApi = {
  getSystemStatus: (): Promise<SystemStatus> => {
    return api.get<SystemStatus>('/monitoring/system-status');
  },

  getApiMetrics: (): Promise<ApiMetrics> => {
    return api.get<ApiMetrics>('/monitoring/api-metrics');
  },

  getActiveUsers: (): Promise<ActiveUsersData> => {
    return api.get<ActiveUsersData>('/monitoring/active-users');
  },
};
