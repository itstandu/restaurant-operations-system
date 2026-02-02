'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle,
  ChefHat,
  Clock,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Spinner,
} from '@/components/ui';
import { kitchenApi } from '@/lib/kitchen-api';
import { ordersApi } from '@/lib/orders-api';
import { cn } from '@/lib/utils';

export default function KitchenMonitorPage() {
  const { data: kitchenStats, isLoading: isLoadingKitchen } = useQuery({
    queryKey: ['kitchen-statistics'],
    queryFn: kitchenApi.getStatistics,
    refetchInterval: 10000,
  });

  const { data: orderStats, isLoading: isLoadingOrders } = useQuery({
    queryKey: ['order-statistics'],
    queryFn: ordersApi.getStatistics,
    refetchInterval: 10000,
  });

  const { data: kitchenOrders } = useQuery({
    queryKey: ['kitchen-orders-monitor'],
    queryFn: () =>
      kitchenApi.getOrders({
        status: ['CONFIRMED', 'PREPARING', 'READY'],
        limit: 100,
      }),
    refetchInterval: 10000,
  });

  const orders = kitchenOrders?.data ?? [];

  // Calculate average preparation time (mock calculation based on order age)
  const getAverageWaitTime = () => {
    if (orders.length === 0) {
      return 0;
    }
    const now = new Date();
    const totalMins = orders.reduce((sum, order) => {
      const created = new Date(order.createdAt);
      return sum + Math.floor((now.getTime() - created.getTime()) / 60000);
    }, 0);
    return Math.round(totalMins / orders.length);
  };

  // Count orders by urgency
  const getUrgencyStats = () => {
    const now = new Date();
    let normal = 0;
    let warning = 0;
    let critical = 0;

    orders.forEach((order) => {
      const created = new Date(order.createdAt);
      const diffMins = Math.floor((now.getTime() - created.getTime()) / 60000);

      if (diffMins >= 30) {
        critical++;
      } else if (diffMins >= 15) {
        warning++;
      } else {
        normal++;
      }
    });

    return { normal, warning, critical };
  };

  // Get orders by status distribution
  const getStatusDistribution = () => {
    const confirmed = orders.filter((o) => o.status === 'CONFIRMED').length;
    const preparing = orders.filter((o) => o.status === 'PREPARING').length;
    const ready = orders.filter((o) => o.status === 'READY').length;
    const total = confirmed + preparing + ready;

    return {
      confirmed,
      preparing,
      ready,
      total,
      confirmedPct: total > 0 ? Math.round((confirmed / total) * 100) : 0,
      preparingPct: total > 0 ? Math.round((preparing / total) * 100) : 0,
      readyPct: total > 0 ? Math.round((ready / total) * 100) : 0,
    };
  };

  // Get kitchen load indicator
  const getKitchenLoad = () => {
    const totalActiveOrders =
      (kitchenStats?.orders.confirmed ?? 0) +
      (kitchenStats?.orders.preparing ?? 0);

    if (totalActiveOrders <= 5) {
      return {
        level: 'low',
        label: 'Thấp',
        color: 'text-green-500',
        bgColor: 'bg-green-500',
      };
    }
    if (totalActiveOrders <= 10) {
      return {
        level: 'medium',
        label: 'Trung bình',
        color: 'text-yellow-500',
        bgColor: 'bg-yellow-500',
      };
    }
    if (totalActiveOrders <= 15) {
      return {
        level: 'high',
        label: 'Cao',
        color: 'text-orange-500',
        bgColor: 'bg-orange-500',
      };
    }
    return {
      level: 'critical',
      label: 'Quá tải',
      color: 'text-red-500',
      bgColor: 'bg-red-500',
    };
  };

  const avgWaitTime = getAverageWaitTime();
  const urgencyStats = getUrgencyStats();
  const statusDist = getStatusDistribution();
  const kitchenLoad = getKitchenLoad();

  const isLoading = isLoadingKitchen || isLoadingOrders;

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/kitchen">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Quay lại
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Kitchen Monitor</h1>
            <p className="text-sm text-muted-foreground">
              Dashboard giám sát hoạt động bếp
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Activity className="h-4 w-4 animate-pulse text-green-500" />
          Cập nhật tự động mỗi 10 giây
        </div>
      </div>

      {/* Main Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Active Orders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Đơn đang xử lý
            </CardTitle>
            <ChefHat className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{statusDist.total}</div>
            <p className="text-xs text-muted-foreground">
              {statusDist.confirmed} chờ · {statusDist.preparing} nấu ·{' '}
              {statusDist.ready} sẵn sàng
            </p>
          </CardContent>
        </Card>

        {/* Average Wait Time */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Thời gian chờ TB
            </CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{avgWaitTime} phút</div>
            <p className="text-xs text-muted-foreground">Tính từ lúc tạo đơn</p>
          </CardContent>
        </Card>

        {/* Kitchen Load */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Tải bếp</CardTitle>
            <TrendingUp className={cn('h-4 w-4', kitchenLoad.color)} />
          </CardHeader>
          <CardContent>
            <div className={cn('text-3xl font-bold', kitchenLoad.color)}>
              {kitchenLoad.label}
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-muted">
              <div
                className={cn(
                  'h-full rounded-full transition-all',
                  kitchenLoad.bgColor,
                )}
                style={{
                  width: `${Math.min(((kitchenStats?.orders.confirmed ?? 0) + (kitchenStats?.orders.preparing ?? 0)) * 5, 100)}%`,
                }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Completed Today */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Hoàn thành hôm nay
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {orderStats?.completedOrders ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Doanh thu:{' '}
              {new Intl.NumberFormat('vi-VN', {
                style: 'currency',
                currency: 'VND',
              }).format(orderStats?.todayRevenue ?? 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Order Status Distribution */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Phân bố trạng thái đơn</CardTitle>
            <CardDescription>
              Tỷ lệ đơn hàng theo trạng thái trong bếp
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Confirmed */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-blue-500" />
                    Chờ xử lý
                  </span>
                  <span className="font-medium">
                    {statusDist.confirmed} ({statusDist.confirmedPct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-all"
                    style={{ width: `${statusDist.confirmedPct}%` }}
                  />
                </div>
              </div>

              {/* Preparing */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-orange-500" />
                    Đang nấu
                  </span>
                  <span className="font-medium">
                    {statusDist.preparing} ({statusDist.preparingPct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-orange-500 transition-all"
                    style={{ width: `${statusDist.preparingPct}%` }}
                  />
                </div>
              </div>

              {/* Ready */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-green-500" />
                    Sẵn sàng
                  </span>
                  <span className="font-medium">
                    {statusDist.ready} ({statusDist.readyPct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-green-500 transition-all"
                    style={{ width: `${statusDist.readyPct}%` }}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Urgency Overview */}
        <Card>
          <CardHeader>
            <CardTitle>Đơn theo mức độ khẩn cấp</CardTitle>
            <CardDescription>Phân loại theo thời gian chờ</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Normal */}
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
                    <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="font-medium">Bình thường</p>
                    <p className="text-xs text-muted-foreground">
                      Dưới 15 phút
                    </p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-green-600">
                  {urgencyStats.normal}
                </span>
              </div>

              {/* Warning */}
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-100 dark:bg-orange-900">
                    <Clock className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <p className="font-medium">Cần chú ý</p>
                    <p className="text-xs text-muted-foreground">15-30 phút</p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-orange-600">
                  {urgencyStats.warning}
                </span>
              </div>

              {/* Critical */}
              <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 dark:bg-red-900">
                    <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
                  </div>
                  <div>
                    <p className="font-medium text-red-600 dark:text-red-400">
                      Khẩn cấp
                    </p>
                    <p className="text-xs text-red-500">Trên 30 phút</p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-red-600">
                  {urgencyStats.critical}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Item Statistics */}
      {kitchenStats && (
        <Card>
          <CardHeader>
            <CardTitle>Thống kê món ăn</CardTitle>
            <CardDescription>
              Số lượng món theo trạng thái trong tất cả đơn hàng
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="flex items-center gap-4 rounded-lg border p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100 dark:bg-yellow-900">
                  <Clock className="h-6 w-6 text-yellow-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Chờ nấu</p>
                  <p className="text-2xl font-bold">
                    {kitchenStats.items.pending}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-lg border p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 dark:bg-orange-900">
                  <ChefHat className="h-6 w-6 text-orange-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Đang nấu</p>
                  <p className="text-2xl font-bold">
                    {kitchenStats.items.preparing}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-lg border p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Sẵn sàng</p>
                  <p className="text-2xl font-bold">
                    {kitchenStats.items.ready}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Thao tác nhanh</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/kitchen">
                <ChefHat className="mr-2 h-4 w-4" />
                Mở Kitchen Display
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/orders">Quản lý đơn hàng</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
