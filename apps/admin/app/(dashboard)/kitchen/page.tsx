'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChefHat,
  Clock,
  CookingPot,
  RefreshCw,
  Timer,
  Utensils,
} from 'lucide-react';
import * as React from 'react';

import { Badge, Button, Card, CardContent, Spinner } from '@/components/ui';
import { kitchenApi } from '@/lib/kitchen-api';
import type { Order, OrderItem, OrderItemStatus } from '@/lib/orders-api';
import { cn } from '@/lib/utils';

const ITEM_STATUS_COLORS: Record<OrderItemStatus, string> = {
  PENDING:
    'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300 border-yellow-300',
  PREPARING:
    'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300 border-orange-300',
  READY:
    'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 border-green-300',
  SERVED:
    'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300 border-gray-300',
};

const ITEM_STATUS_LABELS: Record<OrderItemStatus, string> = {
  PENDING: 'Chờ',
  PREPARING: 'Đang nấu',
  READY: 'Sẵn sàng',
  SERVED: 'Đã phục vụ',
};

const ORDER_STATUS_COLORS: Record<string, string> = {
  CONFIRMED: 'bg-blue-500',
  PREPARING: 'bg-orange-500',
  READY: 'bg-green-500',
};

const NEXT_STATUS: Record<OrderItemStatus, OrderItemStatus | null> = {
  PENDING: 'PREPARING',
  PREPARING: 'READY',
  READY: 'SERVED',
  SERVED: null,
};

export default function KitchenPage() {
  const queryClient = useQueryClient();
  const [autoRefresh, setAutoRefresh] = React.useState(true);

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['kitchen-orders'],
    queryFn: () =>
      kitchenApi.getOrders({
        status: ['CONFIRMED', 'PREPARING', 'READY'],
        limit: 50,
      }),
    refetchInterval: autoRefresh ? 10000 : false, // Auto-refresh every 10 seconds
  });

  const { data: statistics, refetch: refetchStats } = useQuery({
    queryKey: ['kitchen-statistics'],
    queryFn: kitchenApi.getStatistics,
    refetchInterval: autoRefresh ? 10000 : false,
  });

  const orders = data?.data ?? [];

  const updateItemMutation = useMutation({
    mutationFn: ({
      orderId,
      itemId,
      status,
    }: {
      orderId: string;
      itemId: string;
      status: OrderItemStatus;
    }) => kitchenApi.updateItemStatus(orderId, itemId, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kitchen-orders'] });
      queryClient.invalidateQueries({ queryKey: ['kitchen-statistics'] });
    },
  });

  const handleItemStatusChange = (
    orderId: string,
    itemId: string,
    currentStatus: OrderItemStatus,
  ) => {
    const nextStatus = NEXT_STATUS[currentStatus];
    if (nextStatus) {
      updateItemMutation.mutate({ orderId, itemId, status: nextStatus });
    }
  };

  const getElapsedTime = (dateStr: string) => {
    const now = new Date();
    const created = new Date(dateStr);
    const diffMs = now.getTime() - created.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return '< 1 phút';
    if (diffMins < 60) return `${diffMins} phút`;
    const diffHours = Math.floor(diffMins / 60);
    return `${diffHours}h ${diffMins % 60}p`;
  };

  const getUrgencyClass = (dateStr: string) => {
    const now = new Date();
    const created = new Date(dateStr);
    const diffMins = Math.floor((now.getTime() - created.getTime()) / 60000);

    if (diffMins >= 30) return 'border-red-500 bg-red-50 dark:bg-red-950';
    if (diffMins >= 15) {
      return 'border-orange-500 bg-orange-50 dark:bg-orange-950';
    }
    return '';
  };

  const handleRefresh = () => {
    refetch();
    refetchStats();
  };

  // Group orders by status for columns
  const confirmedOrders = orders.filter((o) => o.status === 'CONFIRMED');
  const preparingOrders = orders.filter((o) => o.status === 'PREPARING');
  const readyOrders = orders.filter((o) => o.status === 'READY');

  return (
    <div className="min-h-screen space-y-4 p-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ChefHat className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Kitchen Display</h1>
            <p className="text-sm text-muted-foreground">
              Màn hình hiển thị bếp
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* Statistics */}
          {statistics && (
            <div className="flex items-center gap-4 rounded-lg border bg-card px-4 py-2">
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Chờ xác nhận</p>
                <p className="text-xl font-bold text-blue-500">
                  {statistics.orders.confirmed}
                </p>
              </div>
              <div className="h-8 w-px bg-border" />
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Đang nấu</p>
                <p className="text-xl font-bold text-orange-500">
                  {statistics.orders.preparing}
                </p>
              </div>
              <div className="h-8 w-px bg-border" />
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Sẵn sàng</p>
                <p className="text-xl font-bold text-green-500">
                  {statistics.orders.ready}
                </p>
              </div>
            </div>
          )}

          {/* Controls */}
          <Button
            variant={autoRefresh ? 'default' : 'outline'}
            size="sm"
            onClick={() => setAutoRefresh(!autoRefresh)}
          >
            <Timer className="mr-2 h-4 w-4" />
            {autoRefresh ? 'Auto: ON' : 'Auto: OFF'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isFetching}
          >
            <RefreshCw
              className={cn('mr-2 h-4 w-4', isFetching && 'animate-spin')}
            />
            Làm mới
          </Button>
        </div>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="flex h-96 items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : orders.length === 0 ? (
        <Card className="flex h-96 items-center justify-center">
          <CardContent className="text-center">
            <ChefHat className="mx-auto mb-4 h-16 w-16 text-muted-foreground" />
            <h3 className="text-lg font-medium">Không có đơn nào trong bếp</h3>
            <p className="text-muted-foreground">
              Các đơn hàng mới sẽ xuất hiện ở đây
            </p>
          </CardContent>
        </Card>
      ) : (
        /* Kitchen Board - 3 Columns */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* CONFIRMED Column */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-lg bg-blue-500 px-4 py-2 text-white">
              <Clock className="h-5 w-5" />
              <span className="font-semibold">Chờ xử lý</span>
              <Badge variant="secondary" className="ml-auto">
                {confirmedOrders.length}
              </Badge>
            </div>
            <div className="space-y-3">
              {confirmedOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  getElapsedTime={getElapsedTime}
                  getUrgencyClass={getUrgencyClass}
                  onItemStatusChange={handleItemStatusChange}
                  isUpdating={updateItemMutation.isPending}
                />
              ))}
            </div>
          </div>

          {/* PREPARING Column */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-white">
              <CookingPot className="h-5 w-5" />
              <span className="font-semibold">Đang nấu</span>
              <Badge variant="secondary" className="ml-auto">
                {preparingOrders.length}
              </Badge>
            </div>
            <div className="space-y-3">
              {preparingOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  getElapsedTime={getElapsedTime}
                  getUrgencyClass={getUrgencyClass}
                  onItemStatusChange={handleItemStatusChange}
                  isUpdating={updateItemMutation.isPending}
                />
              ))}
            </div>
          </div>

          {/* READY Column */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-lg bg-green-500 px-4 py-2 text-white">
              <Utensils className="h-5 w-5" />
              <span className="font-semibold">Sẵn sàng phục vụ</span>
              <Badge variant="secondary" className="ml-auto">
                {readyOrders.length}
              </Badge>
            </div>
            <div className="space-y-3">
              {readyOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  getElapsedTime={getElapsedTime}
                  getUrgencyClass={getUrgencyClass}
                  onItemStatusChange={handleItemStatusChange}
                  isUpdating={updateItemMutation.isPending}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface OrderCardProps {
  order: Order;
  getElapsedTime: (dateStr: string) => string;
  getUrgencyClass: (dateStr: string) => string;
  onItemStatusChange: (
    orderId: string,
    itemId: string,
    currentStatus: OrderItemStatus,
  ) => void;
  isUpdating: boolean;
}

function OrderCard({
  order,
  getElapsedTime,
  getUrgencyClass,
  onItemStatusChange,
  isUpdating,
}: OrderCardProps) {
  // Get items that are not yet served
  const activeItems = order.items.filter((item) => item.status !== 'SERVED');

  return (
    <Card
      className={cn(
        'overflow-hidden border-2 transition-all',
        getUrgencyClass(order.createdAt),
      )}
    >
      {/* Order Header */}
      <div
        className={cn(
          'flex items-center justify-between px-4 py-2 text-white',
          ORDER_STATUS_COLORS[order.status],
        )}
      >
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold">{order.orderNumber}</span>
          {order.table && (
            <Badge variant="secondary" className="bg-white/20">
              Bàn {order.table.number}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1 text-sm">
          <Clock className="h-4 w-4" />
          {getElapsedTime(order.createdAt)}
        </div>
      </div>

      {/* Order Items */}
      <CardContent className="space-y-2 p-3">
        {activeItems.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Tất cả món đã được phục vụ
          </p>
        ) : (
          activeItems.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              orderId={order.id}
              onStatusChange={onItemStatusChange}
              isUpdating={isUpdating}
            />
          ))
        )}

        {/* Customer note */}
        {order.note && (
          <div className="mt-2 rounded border-l-4 border-yellow-500 bg-yellow-50 p-2 text-sm dark:bg-yellow-950">
            <strong>Ghi chú:</strong> {order.note}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface ItemRowProps {
  item: OrderItem;
  orderId: string;
  onStatusChange: (
    orderId: string,
    itemId: string,
    currentStatus: OrderItemStatus,
  ) => void;
  isUpdating: boolean;
}

function ItemRow({ item, orderId, onStatusChange, isUpdating }: ItemRowProps) {
  const nextStatus = NEXT_STATUS[item.status];
  const canAdvance = nextStatus !== null;

  return (
    <div
      className={cn(
        'flex items-center justify-between rounded-lg border p-2',
        ITEM_STATUS_COLORS[item.status],
      )}
    >
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold">{item.quantity}x</span>
          <span className="font-medium">{item.menuItemName}</span>
        </div>
        {item.note && (
          <p className="mt-1 text-xs italic text-muted-foreground">
            {item.note}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Badge
          variant="outline"
          className={cn('text-xs', ITEM_STATUS_COLORS[item.status])}
        >
          {ITEM_STATUS_LABELS[item.status]}
        </Badge>

        {canAdvance && (
          <Button
            size="sm"
            variant={item.status === 'PENDING' ? 'default' : 'secondary'}
            onClick={() => onStatusChange(orderId, item.id, item.status)}
            disabled={isUpdating}
            className="h-8 whitespace-nowrap text-xs"
          >
            {item.status === 'PENDING' && 'Bắt đầu nấu'}
            {item.status === 'PREPARING' && 'Xong'}
            {item.status === 'READY' && 'Đã phục vụ'}
          </Button>
        )}
      </div>
    </div>
  );
}
