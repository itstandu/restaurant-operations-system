'use client';

import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { BarChart3, Calendar, Download, TrendingUp, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import * as React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from '@/components/ui';
import { useToast } from '@/hooks/use-toast';
import { type ReportQueryParams, reportsApi } from '@/lib/reports-api';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

export default function ReportsPage() {
  const t = useTranslations('UI.reports');
  const [period, setPeriod] = React.useState<
    'daily' | 'weekly' | 'monthly' | 'custom'
  >('daily');
  const [startDate, setStartDate] = React.useState<string>('');
  const [endDate, setEndDate] = React.useState<string>('');
  const { toast } = useToast();

  const queryParams: ReportQueryParams = React.useMemo(() => {
    const params: ReportQueryParams = { period };
    if (period === 'custom' && startDate && endDate) {
      params.startDate = startDate;
      params.endDate = endDate;
    }
    return params;
  }, [period, startDate, endDate]);

  const { data: salesReport, isLoading: salesLoading } = useQuery({
    queryKey: ['reports', 'sales', queryParams],
    queryFn: () => reportsApi.getSalesReport(queryParams),
  });

  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['reports', 'analytics', queryParams],
    queryFn: () => reportsApi.getOrderAnalytics(queryParams),
  });

  const { data: summary } = useQuery({
    queryKey: ['reports', 'dashboard'],
    queryFn: () => reportsApi.getDashboardSummary(),
  });

  const handleExportSales = async () => {
    let url: string | null = null;
    try {
      const blob = await reportsApi.exportSalesCSV(queryParams);
      url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sales-report-${dayjs().toISOString()}.csv`;
      a.click();
    } catch (error) {
      toast({
        title: t('exportFailed'),
        description:
          error instanceof Error ? error.message : t('exportSalesFailedDesc'),
        variant: 'destructive',
      });
    } finally {
      if (url) window.URL.revokeObjectURL(url);
    }
  };

  const handleExportAnalytics = async () => {
    let url: string | null = null;
    try {
      const blob = await reportsApi.exportAnalyticsCSV(queryParams);
      url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analytics-report-${dayjs().toISOString()}.csv`;
      a.click();
    } catch (error) {
      toast({
        title: t('exportFailed'),
        description:
          error instanceof Error
            ? error.message
            : t('exportAnalyticsFailedDesc'),
        variant: 'destructive',
      });
    } finally {
      if (url) window.URL.revokeObjectURL(url);
    }
  };

  const handleExportSalesPDF = async () => {
    let url: string | null = null;
    try {
      const blob = await reportsApi.exportSalesPDF(queryParams);
      url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sales-report-${dayjs().format('YYYY-MM-DD')}.pdf`;
      a.click();
    } catch (error) {
      toast({
        title: t('exportFailed'),
        description:
          error instanceof Error
            ? error.message
            : t('exportSalesPdfFailedDesc'),
        variant: 'destructive',
      });
    } finally {
      if (url) window.URL.revokeObjectURL(url);
    }
  };

  const handleExportAnalyticsPDF = async () => {
    let url: string | null = null;
    try {
      const blob = await reportsApi.exportAnalyticsPDF(queryParams);
      url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analytics-report-${dayjs().format('YYYY-MM-DD')}.pdf`;
      a.click();
    } catch (error) {
      toast({
        title: t('exportFailed'),
        description:
          error instanceof Error
            ? error.message
            : t('exportAnalyticsPdfFailedDesc'),
        variant: 'destructive',
      });
    } finally {
      if (url) window.URL.revokeObjectURL(url);
    }
  };

  const statusChartData = React.useMemo(() => {
    if (!analytics) return [];
    return Object.entries(analytics.statusBreakdown).map(([name, value]) => ({
      name,
      value,
    }));
  }, [analytics]);

  const paymentMethodData = React.useMemo(() => {
    if (!salesReport) return [];
    return Object.entries(salesReport.paymentMethodBreakdown).map(
      ([name, value]) => ({
        name,
        value,
      }),
    );
  }, [salesReport]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-muted-foreground">{t('subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleExportSales} variant="outline" size="sm">
            <Download className="mr-2 h-4 w-4" />
            {t('exportSales')}
          </Button>
          <Button onClick={handleExportSalesPDF} variant="outline" size="sm">
            <Download className="mr-2 h-4 w-4" />
            {t('exportSalesPdf')}
          </Button>
          <Button onClick={handleExportAnalytics} variant="outline" size="sm">
            <Download className="mr-2 h-4 w-4" />
            {t('exportAnalytics')}
          </Button>
          <Button
            onClick={handleExportAnalyticsPDF}
            variant="outline"
            size="sm"
          >
            <Download className="mr-2 h-4 w-4" />
            {t('exportAnalyticsPdf')}
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <Select
          value={period}
          onValueChange={(v) =>
            setPeriod(v as 'daily' | 'weekly' | 'monthly' | 'custom')
          }
        >
          <SelectTrigger className="w-48">
            <Calendar className="mr-2 h-4 w-4" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="daily">{t('periodDaily')}</SelectItem>
            <SelectItem value="weekly">{t('periodWeekly')}</SelectItem>
            <SelectItem value="monthly">{t('periodMonthly')}</SelectItem>
            <SelectItem value="custom">{t('periodCustom')}</SelectItem>
          </SelectContent>
        </Select>

        {period === 'custom' && (
          <>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-md border px-3 py-2"
            />
            <span>-</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-md border px-3 py-2"
            />
          </>
        )}
      </div>

      {summary && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                {t('todayOrders')}
              </CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.todayOrders}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                {t('todayRevenue')}
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {summary.todayRevenue.toLocaleString()} đ
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                {t('activeOrders')}
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.activeOrders}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                {t('totalMenuItems')}
              </CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.totalMenuItems}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {salesLoading || analyticsLoading ? (
        <div className="flex h-96 items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t('salesOverview')}</CardTitle>
                <CardDescription>
                  {t('totalOrders')}: {salesReport?.totalOrders || 0} |{' '}
                  {t('totalRevenue')}:{' '}
                  {salesReport?.totalRevenue.toLocaleString() || 0} đ
                </CardDescription>
              </CardHeader>
              <CardContent>
                {paymentMethodData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={paymentMethodData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="value" fill="#8884d8" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                    {t('noData')}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t('ordersByStatus')}</CardTitle>
                <CardDescription>{t('statusDistribution')}</CardDescription>
              </CardHeader>
              <CardContent>
                {statusChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={statusChartData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={(entry) => `${entry.name}: ${entry.value}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {statusChartData.map((_, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                    {t('noData')}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{t('topSellingItems')}</CardTitle>
              <CardDescription>{t('top10Items')}</CardDescription>
            </CardHeader>
            <CardContent>
              {analytics && analytics.topSellingItems.length > 0 ? (
                <div className="space-y-2">
                  {analytics.topSellingItems.map((item, index) => (
                    <div
                      key={item.menuItemId}
                      className="flex items-center justify-between border-b pb-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-muted-foreground">
                          #{index + 1}
                        </span>
                        <span>{item.menuItemName}</span>
                      </div>
                      <div className="flex gap-4 text-sm">
                        <span className="text-muted-foreground">
                          {t('quantity')}: {item.totalQuantity}
                        </span>
                        <span className="font-medium">
                          {item.totalRevenue.toLocaleString()} đ
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-[200px] items-center justify-center text-muted-foreground">
                  {t('noData')}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('ordersByHour')}</CardTitle>
              <CardDescription>{t('hourlyDistribution')}</CardDescription>
            </CardHeader>
            <CardContent>
              {analytics && analytics.ordersByHour.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={analytics.ordersByHour}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="hour" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke="#8884d8"
                      activeDot={{ r: 8 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                  {t('noData')}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
