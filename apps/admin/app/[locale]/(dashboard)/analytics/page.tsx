'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  ChefHat,
  DollarSign,
  ShoppingCart,
  Timer,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { analyticsApi, type AnalyticsPeriod } from '@/lib/analytics-api';
import { cn } from '@/lib/utils';

const CHART_COLORS = [
  '#8884d8',
  '#82ca9d',
  '#ffc658',
  '#ff7300',
  '#0088fe',
  '#00c49f',
  '#ffbb28',
  '#ff8042',
  '#a4de6c',
  '#d0ed57',
];

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat('vi-VN').format(value);
}

function ChangeIndicator({
  value,
  suffix = '%',
}: {
  value: number;
  suffix?: string;
}) {
  const isPositive = value > 0;
  const isZero = value === 0;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-sm font-medium',
        isPositive && 'text-green-600',
        !isPositive && !isZero && 'text-red-600',
        isZero && 'text-muted-foreground',
      )}
    >
      {isPositive ? (
        <ArrowUp className="h-3 w-3" />
      ) : !isZero ? (
        <ArrowDown className="h-3 w-3" />
      ) : null}
      {isPositive ? '+' : ''}
      {value}
      {suffix}
    </span>
  );
}

export default function AnalyticsPage() {
  const t = useTranslations('UI.analytics');
  const [period, setPeriod] = useState<AnalyticsPeriod>('monthly');
  const queryParams = { period };

  const { data: revenueTrend, isLoading: trendLoading } = useQuery({
    queryKey: ['analytics', 'revenue-trend', period],
    queryFn: () => analyticsApi.getRevenueTrend(queryParams),
  });

  const { data: revenueByCategory, isLoading: categoryLoading } = useQuery({
    queryKey: ['analytics', 'revenue-by-category', period],
    queryFn: () => analyticsApi.getRevenueByCategory(queryParams),
  });

  const { data: peakHours, isLoading: peakLoading } = useQuery({
    queryKey: ['analytics', 'peak-hours', period],
    queryFn: () => analyticsApi.getPeakHours(queryParams),
  });

  const { data: comparison, isLoading: comparisonLoading } = useQuery({
    queryKey: ['analytics', 'revenue-comparison', period],
    queryFn: () => analyticsApi.getRevenueComparison(queryParams),
  });

  const { data: customers, isLoading: customersLoading } = useQuery({
    queryKey: ['analytics', 'customers', period],
    queryFn: () => analyticsApi.getCustomerAnalytics(queryParams),
  });

  const { data: staffPerf, isLoading: staffLoading } = useQuery({
    queryKey: ['analytics', 'staff-performance', period],
    queryFn: () => analyticsApi.getStaffPerformance(queryParams),
  });

  const { data: forecast, isLoading: forecastLoading } = useQuery({
    queryKey: ['analytics', 'demand-forecast'],
    queryFn: () => analyticsApi.getDemandForecast(),
  });

  const { data: tableUtil, isLoading: tableLoading } = useQuery({
    queryKey: ['analytics', 'table-utilization', period],
    queryFn: () => analyticsApi.getTableUtilization(queryParams),
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-muted-foreground">{t('subtitle')}</p>
        </div>
        <Select
          value={period}
          onValueChange={(v) => setPeriod(v as AnalyticsPeriod)}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="daily">{t('daily')}</SelectItem>
            <SelectItem value="weekly">{t('weekly')}</SelectItem>
            <SelectItem value="monthly">{t('monthly')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Revenue Comparison Cards */}
      {comparisonLoading ? (
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-20" />
                <Skeleton className="mt-2 h-4 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : comparison ? (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                {t('totalRevenue')}
              </CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(comparison.current.totalRevenue)}
              </div>
              <ChangeIndicator value={comparison.revenueChange} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                {t('totalOrders')}
              </CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatNumber(comparison.current.totalOrders)}
              </div>
              <ChangeIndicator value={comparison.orderChange} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                {t('avgOrderValue')}
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(comparison.current.avgOrderValue)}
              </div>
              <p className="text-xs text-muted-foreground">
                {t('previousPeriod')}:{' '}
                {formatCurrency(comparison.previous.avgOrderValue)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                {t('totalCustomers')}
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {customers
                  ? formatNumber(customers.summary.totalCustomers)
                  : '-'}
              </div>
              <p className="text-xs text-muted-foreground">
                {t('avgOrdersPerCustomer')}:{' '}
                {customers?.summary.avgOrdersPerCustomer ?? 0}
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Revenue Trend + Revenue by Category */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('revenueTrend')}</CardTitle>
          </CardHeader>
          <CardContent>
            {trendLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : revenueTrend && revenueTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={revenueTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="period"
                    tickFormatter={(v) =>
                      new Date(v).toLocaleDateString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                      })
                    }
                  />
                  <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    labelFormatter={(v) => new Date(v).toLocaleString('vi-VN')}
                    formatter={(value, name) => [
                      name === 'revenue'
                        ? formatCurrency(Number(value))
                        : formatNumber(Number(value)),
                      name === 'revenue' ? t('revenue') : t('orderCount'),
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#8884d8"
                    fill="#8884d8"
                    fillOpacity={0.3}
                  />
                  <Line type="monotone" dataKey="orderCount" stroke="#82ca9d" />
                </AreaChart>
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
            <CardTitle>{t('revenueByCategory')}</CardTitle>
          </CardHeader>
          <CardContent>
            {categoryLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : revenueByCategory && revenueByCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={revenueByCategory}
                    dataKey="revenue"
                    nameKey="categoryName"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({
                      name,
                      percent,
                    }: {
                      name?: string;
                      percent?: number;
                    }) => `${name ?? ''} ${((percent ?? 0) * 100).toFixed(0)}%`}
                  >
                    {revenueByCategory.map((_, index) => (
                      <Cell
                        key={index}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatCurrency(Number(value))}
                  />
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

      {/* Peak Hours Heatmap */}
      <Card>
        <CardHeader>
          <CardTitle>{t('peakHours')}</CardTitle>
        </CardHeader>
        <CardContent>
          {peakLoading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : peakHours && peakHours.length > 0 ? (
            <div className="overflow-x-auto">
              <div className="grid min-w-[600px] gap-1">
                {/* Header row - hours */}
                <div className="grid grid-cols-[60px_repeat(24,1fr)] gap-1">
                  <div />
                  {Array.from({ length: 24 }).map((_, h) => (
                    <div
                      key={h}
                      className="text-center text-xs text-muted-foreground"
                    >
                      {h}
                    </div>
                  ))}
                </div>
                {/* Data rows - days */}
                {DAY_KEYS.map((dayKey, dayIdx) => {
                  const dayData = peakHours.filter(
                    (p) => p.dayOfWeek === dayIdx,
                  );
                  const maxOrders = Math.max(
                    ...peakHours.map((p) => p.orderCount),
                    1,
                  );

                  return (
                    <div
                      key={dayIdx}
                      className="grid grid-cols-[60px_repeat(24,1fr)] gap-1"
                    >
                      <div className="flex items-center text-xs font-medium">
                        {t(dayKey)}
                      </div>
                      {Array.from({ length: 24 }).map((_, h) => {
                        const cell = dayData.find((d) => d.hour === h);
                        const intensity = cell
                          ? cell.orderCount / maxOrders
                          : 0;
                        return (
                          <div
                            key={h}
                            className="aspect-square rounded-sm"
                            style={{
                              backgroundColor:
                                intensity > 0
                                  ? `rgba(99, 102, 241, ${Math.max(0.1, intensity)})`
                                  : 'var(--muted)',
                            }}
                            title={
                              cell
                                ? `${t(dayKey)} ${h}:00 - ${cell.orderCount} ${t('orderCount')}, ${formatCurrency(cell.revenue)}`
                                : `${t(dayKey)} ${h}:00`
                            }
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex h-[200px] items-center justify-center text-muted-foreground">
              {t('noData')}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Customer Analytics + Staff Performance */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Top Customers */}
        <Card>
          <CardHeader>
            <CardTitle>{t('topCustomers')}</CardTitle>
          </CardHeader>
          <CardContent>
            {customersLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : customers && customers.topCustomers.length > 0 ? (
              <div className="overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('customerName')}</TableHead>
                      <TableHead className="text-right">
                        {t('orderCount')}
                      </TableHead>
                      <TableHead className="text-right">
                        {t('totalSpent')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customers.topCustomers.map((c, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">
                          {c.customerName}
                        </TableCell>
                        <TableCell className="text-right">
                          {c.orderCount}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(c.totalSpent)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="flex h-[200px] items-center justify-center text-muted-foreground">
                {t('noData')}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Staff Performance */}
        <Card>
          <CardHeader>
            <CardTitle>{t('staffPerformance')}</CardTitle>
          </CardHeader>
          <CardContent>
            {staffLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : staffPerf ? (
              <div className="space-y-4">
                {/* Kitchen Metrics */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border p-3">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Timer className="h-4 w-4" />
                      {t('avgPrepTime')}
                    </div>
                    <p className="mt-1 text-xl font-bold">
                      {staffPerf.kitchenMetrics.avgPrepTimeMinutes}{' '}
                      {t('minutes')}
                    </p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <ChefHat className="h-4 w-4" />
                      {t('totalItemsPrepared')}
                    </div>
                    <p className="mt-1 text-xl font-bold">
                      {formatNumber(
                        staffPerf.kitchenMetrics.totalItemsPrepared,
                      )}
                    </p>
                  </div>
                </div>
                {/* Staff Table */}
                {staffPerf.staff.length > 0 ? (
                  <div className="overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t('staff')}</TableHead>
                          <TableHead className="text-right">
                            {t('paymentCount')}
                          </TableHead>
                          <TableHead className="text-right">
                            {t('totalCollected')}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {staffPerf.staff.map((s) => (
                          <TableRow key={s.userId}>
                            <TableCell className="font-medium">
                              {[s.firstName, s.lastName]
                                .filter(Boolean)
                                .join(' ') || s.email}
                            </TableCell>
                            <TableCell className="text-right">
                              {s.paymentCount}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatCurrency(s.totalCollected)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="flex h-[100px] items-center justify-center text-muted-foreground">
                    {t('noData')}
                  </div>
                )}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {/* Demand Forecast */}
      <Card>
        <CardHeader>
          <CardTitle>{t('demandForecast')}</CardTitle>
        </CardHeader>
        <CardContent>
          {forecastLoading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : forecast && forecast.forecast.length > 0 ? (
            <div className="space-y-4">
              <ResponsiveContainer width="100%" height={300}>
                <LineChart
                  data={[
                    ...forecast.historicalData.map((d) => ({
                      date: new Date(d.day).toLocaleDateString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                      }),
                      orders: d.orderCount,
                      revenue: d.revenue,
                      type: 'historical',
                    })),
                    ...forecast.forecast.map((f) => ({
                      date: new Date(f.date).toLocaleDateString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                      }),
                      predictedOrders: f.predictedOrders,
                      predictedRevenue: f.predictedRevenue,
                      type: 'forecast',
                    })),
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="orders"
                    stroke="#8884d8"
                    name={t('orderCount')}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="predictedOrders"
                    stroke="#8884d8"
                    strokeDasharray="5 5"
                    name={t('predicted')}
                    connectNulls={false}
                  />
                </LineChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-2">
                {forecast.forecast.map((f) => (
                  <Badge key={f.date} variant="outline" className="text-xs">
                    {f.date}: {f.predictedOrders} {t('orderCount')} (
                    {t('confidence')}: {f.confidence}%)
                  </Badge>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex h-[300px] items-center justify-center text-muted-foreground">
              {t('noData')}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Table Utilization */}
      <Card>
        <CardHeader>
          <CardTitle>{t('tableUtilization')}</CardTitle>
        </CardHeader>
        <CardContent>
          {tableLoading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : tableUtil && tableUtil.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={tableUtil}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="tableNumber"
                  label={{
                    value: t('tableNumber'),
                    position: 'insideBottom',
                    offset: -5,
                  }}
                />
                <YAxis />
                <Tooltip
                  formatter={(value, name) => [
                    name === 'totalRevenue'
                      ? formatCurrency(Number(value))
                      : formatNumber(Number(value)),
                    name === 'totalRevenue' ? t('revenue') : t('orderCount'),
                  ]}
                />
                <Bar
                  dataKey="orderCount"
                  fill="#8884d8"
                  name={t('orderCount')}
                />
                <Bar
                  dataKey="totalRevenue"
                  fill="#82ca9d"
                  name={t('revenue')}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[300px] items-center justify-center text-muted-foreground">
              {t('noData')}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
