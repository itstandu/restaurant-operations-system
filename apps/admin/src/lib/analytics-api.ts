import api from './api-client';

export type AnalyticsPeriod = 'daily' | 'weekly' | 'monthly';

export interface AnalyticsQueryParams {
  period?: AnalyticsPeriod;
  startDate?: string;
  endDate?: string;
  limit?: number;
}

export interface RevenueTrendItem {
  period: string;
  revenue: number;
  orderCount: number;
}

export interface RevenueByCategoryItem {
  categoryId: string;
  categoryName: string;
  revenue: number;
  quantity: number;
}

export interface PeakHourItem {
  dayOfWeek: number;
  hour: number;
  orderCount: number;
  revenue: number;
}

export interface RevenueSummary {
  totalOrders: number;
  totalRevenue: number;
  avgOrderValue: number;
}

export interface RevenueComparison {
  current: RevenueSummary;
  previous: RevenueSummary;
  revenueChange: number;
  orderChange: number;
}

export interface TopCustomer {
  customerName: string;
  orderCount: number;
  totalSpent: number;
  lastOrder: string;
}

export interface CustomerAnalytics {
  topCustomers: TopCustomer[];
  summary: {
    totalCustomers: number;
    avgOrderValue: number;
    avgOrdersPerCustomer: number;
  };
}

export interface StaffMember {
  userId: string;
  firstName: string | null;
  lastName: string | null;
  email: string;
  paymentCount: number;
  totalCollected: number;
}

export interface StaffPerformance {
  staff: StaffMember[];
  kitchenMetrics: {
    avgPrepTimeMinutes: number;
    totalItemsPrepared: number;
  };
  orderCompletion: {
    avgCompletionMinutes: number;
    completedOrders: number;
  };
}

export interface ForecastItem {
  date: string;
  predictedOrders: number;
  predictedRevenue: number;
  confidence: number;
}

export interface DemandForecast {
  historicalData: Array<{
    day: string;
    orderCount: number;
    revenue: number;
  }>;
  forecast: ForecastItem[];
  model: string;
  dataPoints: number;
}

export interface TableUtilizationItem {
  tableId: string;
  tableNumber: string;
  capacity: number;
  orderCount: number;
  totalRevenue: number;
}

function buildParams(query?: AnalyticsQueryParams): string {
  if (!query) return '';
  const params = new URLSearchParams();
  if (query.period) params.set('period', query.period);
  if (query.startDate) params.set('startDate', query.startDate);
  if (query.endDate) params.set('endDate', query.endDate);
  if (query.limit) params.set('limit', String(query.limit));
  const str = params.toString();
  return str ? `?${str}` : '';
}

export const analyticsApi = {
  getRevenueTrend: (
    query?: AnalyticsQueryParams,
  ): Promise<RevenueTrendItem[]> =>
    api.get<RevenueTrendItem[]>(
      `/analytics/revenue-trend${buildParams(query)}`,
    ),

  getRevenueByCategory: (
    query?: AnalyticsQueryParams,
  ): Promise<RevenueByCategoryItem[]> =>
    api.get<RevenueByCategoryItem[]>(
      `/analytics/revenue-by-category${buildParams(query)}`,
    ),

  getPeakHours: (query?: AnalyticsQueryParams): Promise<PeakHourItem[]> =>
    api.get<PeakHourItem[]>(`/analytics/peak-hours${buildParams(query)}`),

  getRevenueComparison: (
    query?: AnalyticsQueryParams,
  ): Promise<RevenueComparison> =>
    api.get<RevenueComparison>(
      `/analytics/revenue-comparison${buildParams(query)}`,
    ),

  getCustomerAnalytics: (
    query?: AnalyticsQueryParams,
  ): Promise<CustomerAnalytics> =>
    api.get<CustomerAnalytics>(`/analytics/customers${buildParams(query)}`),

  getStaffPerformance: (
    query?: AnalyticsQueryParams,
  ): Promise<StaffPerformance> =>
    api.get<StaffPerformance>(
      `/analytics/staff-performance${buildParams(query)}`,
    ),

  getDemandForecast: (): Promise<DemandForecast> =>
    api.get<DemandForecast>('/analytics/demand-forecast'),

  getTableUtilization: (
    query?: AnalyticsQueryParams,
  ): Promise<TableUtilizationItem[]> =>
    api.get<TableUtilizationItem[]>(
      `/analytics/table-utilization${buildParams(query)}`,
    ),
};
