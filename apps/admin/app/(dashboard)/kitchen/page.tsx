'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  BellOff,
  ChefHat,
  Clock,
  CookingPot,
  RefreshCw,
  Timer,
  Utensils,
} from 'lucide-react';
import Link from 'next/link';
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

// Custom hook for audio notification
function useAudioNotification() {
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [soundEnabled, setSoundEnabled] = React.useState(true);
  const [hasInteracted, setHasInteracted] = React.useState(false);

  React.useEffect(() => {
    // Create audio element with a notification sound
    // Using a simple beep sound encoded as base64
    const beepSound =
      'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleSlChP/1TQQFFkRtepW1wLRkKQ4scpm85NNqGAomX6HI9bI9AwBLfJe82rdqHAkjYbPE9rY2AAM9dZO1yL9tHggiYLO/8LUyAANEfpK1xL9sHggiYLO/8LMwAANEfpK1xL9sHggiYLO+77MvAANEfpK1xL9sHggiYLO+77IuAANEfpK1xL9sHggiYLO+77IuAANEfpK1w79sHggiYLO+77IuAANEfpK1w79sHgghYLO+77ItAANEfpO1w79tHgghYLO+7rItAANEfpO1w79tHQghYLO+7rIsAANEf5O1w79tHQchYLO+7rIsAANFf5O1wr9uHQchYLS+7bIsAANFf5O1wr9uHAchYLS+7bIrAANFf5O1wr9uHAchYLS97bEqAANFf5O1wr5uHAchYLS97bEqAANFf5O1wb5uGwchYLS97LEpAANFf5S1wb5uGwYhYbS97LAoAANFgJS0wb5vGwYhYbS87K8nAANGgJS0wL5vGgYhYbS87K8mAANGgJSzwL5vGgYhYbS767AmAANGgJSzv75wGgYhYbW767AlAANGgJWzv75wGQUhYrW767AkAANGgJWzv71wGQUhYrW66q8jAANGgJWyvr1xGQUhYrW66a8iAANGgZWyvr1xGAUhYrW66a4hAANGgZWyvb1yGAQhY7a56a4gAANHgZWyu71yFwQhY7a56K0fAANHgZaxu7xzFwQiY7a56KweAANHgpaxurxzFgQiY7a45qwdAANHgpaxurx0FgQiZLe45qsbAANHgpawtrt0FQMiZLe45aoaAANHg5awtrp1FQMiZLe34qkZAANIg5avtbl1FAMiZbe34agYAANIg5evtbl2FAIiZri34KcXAANIg5eutbh2EwIjZ7i24KYWAANIhJeut7h3EwIjZ7i136UVAANJhJettrd3EgEjaLm136QUAANJhJettrd4EgEjaLm13qMTAANJhZestr13EQEjaLq13aIRAANJhZertrx4EQAjabq03aEQAANJhZertrx5EP8iabq03KAPAANKhpeqtbt5D/8ia7u028AOAANKhpeqtLp6Dv4ibLu028AOAANKh5eptr16Dv4ibLy02r8NAANKh5emtLl7Df0ibry017sLAANLh5eltLh7DP0jb7y017oKAANLiJelsbh8C/wjcL2z1bgJAANLiJijsbZ8CvsjcL6y07YIAANMiZiisbV9CfojcsKw0bQHAANNipmhsLN+CPkjdcWuzrEGAANPi5qfrrF/BvgkeciryK0EAANSL5ydrq9/BPYZAL+oz6kCAAA=';

    audioRef.current = new Audio(beepSound);
    audioRef.current.volume = 0.5;

    // Check if sound was previously enabled
    const savedSoundPref = localStorage.getItem('kitchen-sound-enabled');
    if (savedSoundPref !== null) {
      setSoundEnabled(savedSoundPref === 'true');
    }
  }, []);

  const playNotification = React.useCallback(() => {
    if (soundEnabled && hasInteracted && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {
        // Ignore play errors (usually due to autoplay policy)
      });
    }
  }, [soundEnabled, hasInteracted]);

  const toggleSound = React.useCallback(() => {
    const newValue = !soundEnabled;
    setSoundEnabled(newValue);
    localStorage.setItem('kitchen-sound-enabled', String(newValue));

    // Mark as interacted when user clicks
    if (!hasInteracted) {
      setHasInteracted(true);
    }

    // Play test sound when enabling
    if (newValue && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
  }, [soundEnabled, hasInteracted]);

  const enableInteraction = React.useCallback(() => {
    setHasInteracted(true);
  }, []);

  return {
    soundEnabled,
    playNotification,
    toggleSound,
    enableInteraction,
    hasInteracted,
  };
}

export default function KitchenPage() {
  const queryClient = useQueryClient();
  const [autoRefresh, setAutoRefresh] = React.useState(true);
  const previousConfirmedIdsRef = React.useRef<Set<string>>(new Set());
  const {
    soundEnabled,
    playNotification,
    toggleSound,
    enableInteraction,
    hasInteracted,
  } = useAudioNotification();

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

  const orders = React.useMemo(() => data?.data ?? [], [data?.data]);

  React.useEffect(() => {
    const confirmedIds = new Set(
      orders.filter((o) => o.status === 'CONFIRMED').map((o) => o.id),
    );

    const prev = previousConfirmedIdsRef.current;
    if (prev.size > 0) {
      for (const id of confirmedIds) {
        if (!prev.has(id)) {
          playNotification();
          break;
        }
      }
    }

    previousConfirmedIdsRef.current = confirmedIds;
  }, [orders, playNotification]);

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

  const batchUpdateMutation = useMutation({
    mutationFn: ({
      orderId,
      itemIds,
      status,
    }: {
      orderId: string;
      itemIds: string[];
      status: OrderItemStatus;
    }) => kitchenApi.batchUpdateItemStatus(orderId, { itemIds, status }),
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

  const handleBatchStatusChange = (
    orderId: string,
    itemIds: string[],
    status: OrderItemStatus,
  ) => {
    if (itemIds.length > 0) {
      batchUpdateMutation.mutate({ orderId, itemIds, status });
    }
  };

  const getElapsedTime = (dateStr: string) => {
    const now = new Date();
    const created = new Date(dateStr);
    const diffMs = now.getTime() - created.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) {
      return '< 1 phút';
    }
    if (diffMins < 60) {
      return `${diffMins} phút`;
    }
    const diffHours = Math.floor(diffMins / 60);
    return `${diffHours}h ${diffMins % 60}p`;
  };

  const getUrgencyClass = (dateStr: string) => {
    const now = new Date();
    const created = new Date(dateStr);
    const diffMins = Math.floor((now.getTime() - created.getTime()) / 60000);

    if (diffMins >= 30) {
      return 'border-red-500 bg-red-50 dark:bg-red-950';
    }
    if (diffMins >= 15) {
      return 'border-orange-500 bg-orange-50 dark:bg-orange-950';
    }
    return '';
  };

  const handleRefresh = () => {
    enableInteraction();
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
                <p className="text-xs text-muted-foreground">Chờ xử lý</p>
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
          <Button variant="outline" size="sm" asChild>
            <Link href="/kitchen/monitor">
              <BarChart3 className="mr-2 h-4 w-4" />
              Monitor
            </Link>
          </Button>
          <Button
            variant={soundEnabled ? 'default' : 'outline'}
            size="sm"
            onClick={toggleSound}
            title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
          >
            {soundEnabled ? (
              <Bell className="mr-2 h-4 w-4" />
            ) : (
              <BellOff className="mr-2 h-4 w-4" />
            )}
            {soundEnabled ? 'Âm thanh: BẬT' : 'Âm thanh: TẮT'}
          </Button>
          <Button
            variant={autoRefresh ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              enableInteraction();
              setAutoRefresh(!autoRefresh);
            }}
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

      {/* Sound activation notice */}
      {!hasInteracted && soundEnabled && (
        <button
          type="button"
          onClick={enableInteraction}
          className="w-full cursor-pointer rounded-lg border border-yellow-500 bg-yellow-50 p-3 text-center text-sm text-yellow-800 transition-colors hover:bg-yellow-100 dark:bg-yellow-950 dark:text-yellow-200 dark:hover:bg-yellow-900"
        >
          <Bell className="mr-2 inline-block h-4 w-4" />
          Nhấp vào đây để kích hoạt thông báo âm thanh
        </button>
      )}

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
                  onBatchStatusChange={handleBatchStatusChange}
                  isUpdating={
                    updateItemMutation.isPending ||
                    batchUpdateMutation.isPending
                  }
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
                  onBatchStatusChange={handleBatchStatusChange}
                  isUpdating={
                    updateItemMutation.isPending ||
                    batchUpdateMutation.isPending
                  }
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
                  onBatchStatusChange={handleBatchStatusChange}
                  isUpdating={
                    updateItemMutation.isPending ||
                    batchUpdateMutation.isPending
                  }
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
  onBatchStatusChange: (
    orderId: string,
    itemIds: string[],
    status: OrderItemStatus,
  ) => void;
  isUpdating: boolean;
}

function OrderCard({
  order,
  getElapsedTime,
  getUrgencyClass,
  onItemStatusChange,
  onBatchStatusChange,
  isUpdating,
}: OrderCardProps) {
  const activeItems = order.items.filter((item) => item.status !== 'SERVED');
  const pendingIds = order.items
    .filter((i) => i.status === 'PENDING')
    .map((i) => i.id);
  const preparingIds = order.items
    .filter((i) => i.status === 'PREPARING')
    .map((i) => i.id);
  const readyIds = order.items
    .filter((i) => i.status === 'READY')
    .map((i) => i.id);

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
        {(pendingIds.length > 0 ||
          preparingIds.length > 0 ||
          readyIds.length > 0) && (
          <div className="flex flex-wrap gap-1">
            {pendingIds.length > 0 && (
              <Button
                size="sm"
                variant="default"
                className="h-7 text-xs"
                disabled={isUpdating}
                onClick={() =>
                  onBatchStatusChange(order.id, pendingIds, 'PREPARING')
                }
              >
                Bắt đầu nấu tất cả ({pendingIds.length})
              </Button>
            )}
            {preparingIds.length > 0 && (
              <Button
                size="sm"
                variant="secondary"
                className="h-7 text-xs"
                disabled={isUpdating}
                onClick={() =>
                  onBatchStatusChange(order.id, preparingIds, 'READY')
                }
              >
                Xong tất cả ({preparingIds.length})
              </Button>
            )}
            {readyIds.length > 0 && (
              <Button
                size="sm"
                variant="secondary"
                className="h-7 text-xs"
                disabled={isUpdating}
                onClick={() =>
                  onBatchStatusChange(order.id, readyIds, 'SERVED')
                }
              >
                Đã phục vụ tất cả ({readyIds.length})
              </Button>
            )}
          </div>
        )}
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
