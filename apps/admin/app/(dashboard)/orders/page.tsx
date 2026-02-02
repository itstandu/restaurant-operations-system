'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  Ban,
  Check,
  ChefHat,
  Clock,
  CreditCard,
  Download,
  Eye,
  MoreHorizontal,
  Plus,
  Search,
} from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';

import {
  Button,
  Card,
  CardContent,
  DateRangePicker,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Pagination,
  Spinner,
  Table as TableComponent,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { type Order, ordersApi, type OrderStatus } from '@/lib/orders-api';
import { type Table as TableType, tablesApi } from '@/lib/tables-api';
import { cn } from '@/lib/utils';

import { ConfirmDialog } from './confirm-dialog';
import { OrderDetailDialog } from './order-detail-dialog';

const ITEMS_PER_PAGE = 10;

const STATUS_TABS: { label: string; value: OrderStatus | 'ALL' }[] = [
  { label: 'Tất cả', value: 'ALL' },
  { label: 'Chờ xác nhận', value: 'PENDING' },
  { label: 'Đã xác nhận', value: 'CONFIRMED' },
  { label: 'Đang chuẩn bị', value: 'PREPARING' },
  { label: 'Sẵn sàng', value: 'READY' },
  { label: 'Hoàn thành', value: 'COMPLETED' },
  { label: 'Đã hủy', value: 'CANCELLED' },
];

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING:
    'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  CONFIRMED: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  PREPARING:
    'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
  READY: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  COMPLETED: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300',
  PAID: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300',
  CANCELLED: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  PREPARING: 'Đang chuẩn bị',
  READY: 'Sẵn sàng',
  COMPLETED: 'Hoàn thành',
  PAID: 'Đã thanh toán',
  CANCELLED: 'Đã hủy',
};

export default function OrdersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [statusFilter, setStatusFilter] = React.useState<OrderStatus | 'ALL'>(
    'ALL',
  );
  const [tableFilter, setTableFilter] = React.useState<string>('');
  const [startDate, setStartDate] = React.useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = React.useState<Date | undefined>(undefined);
  const [selectedOrder, setSelectedOrder] = React.useState<Order | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = React.useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = React.useState(false);
  const [orderToCancel, setOrderToCancel] = React.useState<Order | null>(null);
  const [isExporting, setIsExporting] = React.useState(false);

  // Debounce search input
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: tables = [] } = useQuery<TableType[]>({
    queryKey: ['tables'],
    queryFn: () => tablesApi.getAll(),
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: [
      'orders',
      page,
      debouncedSearch,
      statusFilter,
      tableFilter,
      startDate?.toISOString(),
      endDate?.toISOString(),
    ],
    queryFn: () =>
      ordersApi.getAll({
        page,
        limit: ITEMS_PER_PAGE,
        search: debouncedSearch || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        tableId: tableFilter || undefined,
        startDate: startDate ? format(startDate, 'yyyy-MM-dd') : undefined,
        endDate: endDate ? format(endDate, 'yyyy-MM-dd') : undefined,
      }),
    refetchInterval: 30000, // Auto-refresh every 30 seconds
  });

  const { data: statistics } = useQuery({
    queryKey: ['order-statistics'],
    queryFn: ordersApi.getStatistics,
    refetchInterval: 30000,
  });

  const orders = data?.data ?? [];
  const totalPages = data?.meta?.totalPages ?? 1;
  const total = data?.meta?.total ?? 0;

  const confirmMutation = useMutation({
    mutationFn: ordersApi.confirm,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order-statistics'] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      ordersApi.cancel(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order-statistics'] });
      setCancelDialogOpen(false);
      setOrderToCancel(null);
    },
  });

  const completeMutation = useMutation({
    mutationFn: ordersApi.complete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order-statistics'] });
    },
  });

  const markPaidMutation = useMutation({
    mutationFn: ordersApi.markPaid,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order-statistics'] });
    },
  });

  const handleViewOrder = (order: Order) => {
    setSelectedOrder(order);
    setDetailDialogOpen(true);
  };

  const handleCancelClick = (order: Order) => {
    setOrderToCancel(order);
    setCancelDialogOpen(true);
  };

  const handleConfirmCancel = () => {
    if (orderToCancel) {
      cancelMutation.mutate({ id: orderToCancel.id });
    }
  };

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      // Fetch all orders with current filters (no pagination limit)
      const allOrders = await ordersApi.getAll({
        limit: 1000, // Get more orders for export
        search: debouncedSearch || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        tableId: tableFilter || undefined,
        startDate: startDate ? format(startDate, 'yyyy-MM-dd') : undefined,
        endDate: endDate ? format(endDate, 'yyyy-MM-dd') : undefined,
      });

      const ordersToExport = allOrders.data || [];

      // Create CSV content
      const headers = [
        'Mã đơn',
        'Bàn',
        'Khách hàng',
        'Số món',
        'Tổng tiền',
        'Trạng thái',
        'Ngày tạo',
        'Ghi chú',
      ];

      const rows = ordersToExport.map((order) => [
        order.orderNumber,
        order.table ? `Bàn ${order.table.number}` : '-',
        order.customerName || '-',
        order.items.length.toString(),
        order.total.toString(),
        STATUS_LABELS[order.status],
        formatDate(order.createdAt),
        order.note || '-',
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map((row) =>
          row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','),
        ),
      ].join('\n');

      // Add BOM for Excel UTF-8 compatibility
      const BOM = '\uFEFF';
      const blob = new Blob([BOM + csvContent], {
        type: 'text/csv;charset=utf-8;',
      });

      // Download file
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `orders_${format(new Date(), 'yyyy-MM-dd_HH-mm')}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      // Export failed silently
    } finally {
      setIsExporting(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getElapsedTime = (dateStr: string) => {
    const now = new Date();
    const created = new Date(dateStr);
    const diffMs = now.getTime() - created.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) {
      return 'Vừa xong';
    }
    if (diffMins < 60) {
      return `${diffMins} phút trước`;
    }
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) {
      return `${diffHours} giờ trước`;
    }
    return `${Math.floor(diffHours / 24)} ngày trước`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Quản lý đơn hàng</h1>
          <p className="text-muted-foreground">
            {statistics ? (
              <>
                Hôm nay: {statistics.todayOrders} đơn | Doanh thu:{' '}
                {formatPrice(statistics.todayRevenue)}
              </>
            ) : (
              `${total} đơn hàng`
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleExportCSV}
            disabled={isExporting || orders.length === 0}
          >
            <Download className="mr-2 h-4 w-4" />
            {isExporting ? 'Đang xuất...' : 'Xuất CSV'}
          </Button>
          <Button variant="outline" asChild>
            <Link href="/kitchen">
              <ChefHat className="mr-2 h-4 w-4" />
              Kitchen Display
            </Link>
          </Button>
          <Button asChild>
            <Link href="/orders/new">
              <Plus className="mr-2 h-4 w-4" />
              Tạo đơn mới
            </Link>
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      {statistics && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Chờ xác nhận</p>
                  <p className="text-2xl font-bold">
                    {statistics.pendingOrders}
                  </p>
                </div>
                <Clock className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Đang chuẩn bị</p>
                  <p className="text-2xl font-bold">
                    {statistics.confirmedOrders + statistics.preparingOrders}
                  </p>
                </div>
                <ChefHat className="h-8 w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Sẵn sàng</p>
                  <p className="text-2xl font-bold">{statistics.readyOrders}</p>
                </div>
                <Check className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Hoàn thành hôm nay
                  </p>
                  <p className="text-2xl font-bold">
                    {statistics.completedOrders}
                  </p>
                </div>
                <CreditCard className="h-8 w-8 text-emerald-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2 border-b pb-4">
        {STATUS_TABS.map((tab) => (
          <Button
            key={tab.value}
            variant={statusFilter === tab.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setStatusFilter(tab.value);
              setPage(1);
            }}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Tìm theo mã đơn, tên khách..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <select
          value={tableFilter}
          onChange={(e) => {
            setTableFilter(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">Tất cả bàn</option>
          {(Array.isArray(tables) ? tables : []).map((table) => (
            <option key={table.id} value={table.id}>
              Bàn {table.number}
            </option>
          ))}
        </select>
        <DateRangePicker
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={(date) => {
            setStartDate(date);
            setPage(1);
          }}
          onEndDateChange={(date) => {
            setEndDate(date);
            setPage(1);
          }}
        />
        <Button variant="outline" onClick={() => refetch()}>
          Làm mới
        </Button>
      </div>

      {/* Orders Table */}
      {isLoading ? (
        <div className="flex h-96 items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <ChefHat className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">
              {debouncedSearch ||
              statusFilter !== 'ALL' ||
              tableFilter ||
              startDate ||
              endDate
                ? 'Không tìm thấy đơn hàng'
                : 'Chưa có đơn hàng nào'}
            </p>
            <p className="text-muted-foreground">
              {debouncedSearch ||
              statusFilter !== 'ALL' ||
              tableFilter ||
              startDate ||
              endDate
                ? 'Thử tìm kiếm với bộ lọc khác'
                : 'Các đơn hàng mới sẽ xuất hiện ở đây'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <TableComponent>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã đơn</TableHead>
                  <TableHead>Bàn</TableHead>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>Số món</TableHead>
                  <TableHead>Tổng tiền</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Thời gian</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">
                      {order.orderNumber}
                    </TableCell>
                    <TableCell>
                      {order.table ? `Bàn ${order.table.number}` : '-'}
                    </TableCell>
                    <TableCell>{order.customerName || '-'}</TableCell>
                    <TableCell>{order.items.length} món</TableCell>
                    <TableCell className="font-medium">
                      {formatPrice(order.total)}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                          STATUS_COLORS[order.status],
                        )}
                      >
                        {STATUS_LABELS[order.status]}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {formatDate(order.createdAt)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {getElapsedTime(order.createdAt)}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => handleViewOrder(order)}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            Xem chi tiết
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />

                          {order.status === 'PENDING' && (
                            <>
                              <DropdownMenuItem
                                onClick={() => confirmMutation.mutate(order.id)}
                                disabled={confirmMutation.isPending}
                              >
                                <Check className="mr-2 h-4 w-4" />
                                Xác nhận đơn
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-red-600"
                                onClick={() => handleCancelClick(order)}
                              >
                                <Ban className="mr-2 h-4 w-4" />
                                Hủy đơn
                              </DropdownMenuItem>
                            </>
                          )}

                          {order.status === 'CONFIRMED' && (
                            <DropdownMenuItem
                              className="text-red-600"
                              onClick={() => handleCancelClick(order)}
                            >
                              <Ban className="mr-2 h-4 w-4" />
                              Hủy đơn
                            </DropdownMenuItem>
                          )}

                          {order.status === 'READY' && (
                            <DropdownMenuItem
                              onClick={() => completeMutation.mutate(order.id)}
                              disabled={completeMutation.isPending}
                            >
                              <Check className="mr-2 h-4 w-4" />
                              Hoàn thành
                            </DropdownMenuItem>
                          )}

                          {order.status === 'COMPLETED' && (
                            <DropdownMenuItem
                              onClick={() => markPaidMutation.mutate(order.id)}
                              disabled={markPaidMutation.isPending}
                            >
                              <CreditCard className="mr-2 h-4 w-4" />
                              Đã thanh toán
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </TableComponent>
          </Card>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center pt-4">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </div>
          )}
        </>
      )}

      {/* Order Detail Dialog */}
      <OrderDetailDialog
        open={detailDialogOpen}
        onClose={() => {
          setDetailDialogOpen(false);
          setSelectedOrder(null);
        }}
        order={selectedOrder}
      />

      {/* Cancel Confirm Dialog */}
      <ConfirmDialog
        open={cancelDialogOpen}
        onClose={() => {
          setCancelDialogOpen(false);
          setOrderToCancel(null);
        }}
        onConfirm={handleConfirmCancel}
        title="Hủy đơn hàng"
        description={`Bạn có chắc muốn hủy đơn hàng "${orderToCancel?.orderNumber}"? Hành động này không thể hoàn tác.`}
        confirmText="Hủy đơn"
        variant="danger"
        isLoading={cancelMutation.isPending}
      />
    </div>
  );
}
