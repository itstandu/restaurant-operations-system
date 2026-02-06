import api from './api-client';

export interface ReportQueryParams {
  period?: 'daily' | 'weekly' | 'monthly' | 'custom';
  startDate?: string;
  endDate?: string;
}

export interface SalesReport {
  period: string;
  startDate: string;
  endDate: string;
  totalOrders: number;
  totalRevenue: number;
  totalTax: number;
  totalSubtotal: number;
  averageOrderValue: number;
  paymentMethodBreakdown: Record<string, number>;
}

export interface OrderAnalytics {
  period: string;
  startDate: string;
  endDate: string;
  statusBreakdown: Record<string, number>;
  topSellingItems: Array<{
    menuItemId: string;
    menuItemName: string;
    totalQuantity: number;
    totalRevenue: number;
  }>;
  ordersByHour: Array<{
    hour: number;
    count: number;
  }>;
}

export interface DashboardSummary {
  todayOrders: number;
  todayRevenue: number;
  activeOrders: number;
  totalMenuItems: number;
}

export const reportsApi = {
  getSalesReport: async (params: ReportQueryParams): Promise<SalesReport> => {
    return api.get<SalesReport>('/reports/sales', { params });
  },

  getOrderAnalytics: async (
    params: ReportQueryParams,
  ): Promise<OrderAnalytics> => {
    return api.get<OrderAnalytics>('/reports/analytics', { params });
  },

  getDashboardSummary: async (): Promise<DashboardSummary> => {
    return api.get<DashboardSummary>('/reports/dashboard');
  },

  exportSalesCSV: async (params: ReportQueryParams): Promise<Blob> => {
    return api.get<Blob>('/reports/export/sales/csv', {
      params,
      responseType: 'blob',
    });
  },

  exportAnalyticsCSV: async (params: ReportQueryParams): Promise<Blob> => {
    return api.get<Blob>('/reports/export/analytics/csv', {
      params,
      responseType: 'blob',
    });
  },

  exportSalesPDF: async (params: ReportQueryParams): Promise<Blob> => {
    return api.get<Blob>('/reports/export/sales/pdf', {
      params,
      responseType: 'blob',
    });
  },

  exportAnalyticsPDF: async (params: ReportQueryParams): Promise<Blob> => {
    return api.get<Blob>('/reports/export/analytics/pdf', {
      params,
      responseType: 'blob',
    });
  },
};
