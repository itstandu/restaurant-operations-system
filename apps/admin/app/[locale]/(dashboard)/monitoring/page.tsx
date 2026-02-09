'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Clock,
  Database,
  HardDrive,
  Server,
  Users,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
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
  Skeleton,
} from '@/components/ui';
import { monitoringApi } from '@/lib/monitoring-api';
import { cn, formatBytes, formatChartTime, formatUptime } from '@/lib/utils';

export default function MonitoringPage() {
  const t = useTranslations('UI.monitoring');

  const {
    data: systemStatus,
    isLoading: statusLoading,
    isError: statusError,
  } = useQuery({
    queryKey: ['monitoring', 'system-status'],
    queryFn: () => monitoringApi.getSystemStatus(),
    refetchInterval: 30000,
  });

  const {
    data: apiMetrics,
    isLoading: metricsLoading,
    isError: metricsError,
  } = useQuery({
    queryKey: ['monitoring', 'api-metrics'],
    queryFn: () => monitoringApi.getApiMetrics(),
    refetchInterval: 30000,
  });

  const {
    data: activeUsers,
    isLoading: usersLoading,
    isError: usersError,
  } = useQuery({
    queryKey: ['monitoring', 'active-users'],
    queryFn: () => monitoringApi.getActiveUsers(),
    refetchInterval: 30000,
  });

  const isLoading = statusLoading || metricsLoading || usersLoading;
  const isError = statusError || metricsError || usersError;

  if (isError) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-muted-foreground">{t('subtitle')}</p>
        </div>
        <Card>
          <CardContent className="flex h-[200px] items-center justify-center">
            <p className="text-destructive">{t('errorLoading')}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-muted-foreground">{t('subtitle')}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-4 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-6 w-24" />
                <Skeleton className="mt-2 h-2 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-4 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-[300px] w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const heapPercent =
    systemStatus && systemStatus.memory.heapTotal > 0
      ? (systemStatus.memory.heapUsed / systemStatus.memory.heapTotal) * 100
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">{t('subtitle')}</p>
      </div>

      {/* Status Cards Row */}
      <div className="grid gap-4 md:grid-cols-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              {t('apiStatus')}
            </CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <Badge
              variant={
                systemStatus?.api.status === 'up' ? 'default' : 'destructive'
              }
              className={cn(
                systemStatus?.api.status === 'up' &&
                  'bg-green-500 hover:bg-green-600',
              )}
            >
              {systemStatus?.api.status === 'up'
                ? t('statusUp')
                : t('statusDown')}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              {t('databaseStatus')}
            </CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Badge
                variant={
                  systemStatus?.database.status === 'up'
                    ? 'default'
                    : 'destructive'
                }
                className={cn(
                  systemStatus?.database.status === 'up' &&
                    'bg-green-500 hover:bg-green-600',
                )}
              >
                {systemStatus?.database.status === 'up'
                  ? t('statusUp')
                  : t('statusDown')}
              </Badge>
              {typeof systemStatus?.database?.responseTime === 'number' && (
                <span className="text-sm text-muted-foreground">
                  {systemStatus.database.responseTime}ms
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              {t('activeUsers')}
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeUsers?.count ?? 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t('uptime')}</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {systemStatus ? formatUptime(systemStatus.api?.uptime) : '-'}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              {t('websocketConnections')}
            </CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {systemStatus?.websockets?.connections ?? 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              {t('redisStatus')}
            </CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <Badge
              variant={
                systemStatus?.redis?.status === 'up' ? 'default' : 'destructive'
              }
              className={cn(
                systemStatus?.redis?.status === 'up' &&
                  'bg-green-500 hover:bg-green-600',
              )}
            >
              {systemStatus?.redis?.status === 'up'
                ? t('statusUp')
                : t('statusDown')}
            </Badge>
          </CardContent>
        </Card>
      </div>

      {/* Memory Usage Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              {t('heapMemory')}
            </CardTitle>
            <HardDrive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold">
              {systemStatus
                ? `${formatBytes(systemStatus.memory.heapUsed)} / ${formatBytes(systemStatus.memory.heapTotal)}`
                : '-'}
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  'h-full rounded-full transition-all',
                  heapPercent > 80 ? 'bg-destructive' : 'bg-green-500',
                )}
                style={{ width: `${Math.min(heapPercent, 100)}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {heapPercent.toFixed(1)}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              {t('rssMemory')}
            </CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {systemStatus ? formatBytes(systemStatus.memory.rss) : '-'}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              {t('externalMemory')}
            </CardTitle>
            <HardDrive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {systemStatus ? formatBytes(systemStatus.memory.external) : '-'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('requestRate')}</CardTitle>
          </CardHeader>
          <CardContent>
            {apiMetrics && apiMetrics.timeSeries.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={apiMetrics.timeSeries}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="timestamp" tickFormatter={formatChartTime} />
                  <YAxis />
                  <Tooltip
                    labelFormatter={(value) => formatChartTime(String(value))}
                  />
                  <Line
                    type="monotone"
                    dataKey="requests"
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

        <Card>
          <CardHeader>
            <CardTitle>{t('responseTime')}</CardTitle>
          </CardHeader>
          <CardContent>
            {apiMetrics && apiMetrics.timeSeries.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={apiMetrics.timeSeries}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="timestamp" tickFormatter={formatChartTime} />
                  <YAxis />
                  <Tooltip
                    labelFormatter={(value) => formatChartTime(String(value))}
                  />
                  <Area
                    type="monotone"
                    dataKey="responseTime"
                    stroke="#82ca9d"
                    fill="#82ca9d"
                    fillOpacity={0.3}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                {t('noData')}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Error Rate Chart */}
      <Card>
        <CardHeader>
          <CardTitle>{t('errorRate')}</CardTitle>
        </CardHeader>
        <CardContent>
          {apiMetrics && apiMetrics.timeSeries.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={apiMetrics.timeSeries}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="timestamp" tickFormatter={formatChartTime} />
                <YAxis />
                <Tooltip
                  labelFormatter={(value) => formatChartTime(String(value))}
                />
                <Line
                  type="monotone"
                  dataKey="errors"
                  stroke="#ef4444"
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
    </div>
  );
}
