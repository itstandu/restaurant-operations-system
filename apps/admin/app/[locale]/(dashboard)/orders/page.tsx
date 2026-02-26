'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  Check,
  ChefHat,
  Clock,
  CreditCard,
  Download,
  Edit,
  Eye,
  Filter,
  MoreHorizontal,
  Plus,
  Search,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import * as React from 'react';

import { AdvancedSearchDialog } from '@/components/orders/advanced-search-dialog';
import { ModifyOrderDialog } from '@/components/orders/modify-order-dialog';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Table as TableComponent,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useLatest } from '@/hooks/use-latest';
import { useQueryParams } from '@/hooks/use-query-params';
import { useToast } from '@/hooks/use-toast';
import { useErrorTranslation } from '@/hooks/useErrorTranslation';
import { getOrderStatusLabel, STATUS_COLORS } from '@/lib/order-constants';
import {
  type Order,
  ordersApi,
  type OrdersQueryParams,
  type OrderStatus,
} from '@/lib/orders-api';
import { ordersParamsParser } from '@/lib/query-params';
import { type Table as TableType, tablesApi } from '@/lib/tables-api';
import { cn, formatDate, formatPrice, getElapsedTime } from '@/lib/utils';
import dayjs from '@/utils/dayjs';

import { OrderDetailDialog } from './order-detail-dialog';

const ITEMS_PER_PAGE = 10;

export default function OrdersPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const t = useTranslations('UI.orders');
  const { translateError } = useErrorTranslation();

  const [params, setParams] = useQueryParams(ordersParamsParser);
  const setParamsRef = useLatest(setParams);

  const [searchInput, setSearchInput] = React.useState(params.q);
  React.useEffect(() => {
    setSearchInput(params.q);
  }, [params.q]);
  React.useEffect(() => {
    const id = setTimeout(() => {
      setParamsRef.current({ q: searchInput, page: 1 });
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput, setParamsRef]);

  const [selectedOrder, setSelectedOrder] = React.useState<Order | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = React.useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = React.useState(false);
  const [orderToCancel, setOrderToCancel] = React.useState<Order | null>(null);
  const [isExporting, setIsExporting] = React.useState(false);
  const [advancedSearchOpen, setAdvancedSearchOpen] = React.useState(false);
  const [modifyDialogOpen, setModifyDialogOpen] = React.useState(false);
  const [orderToModify, setOrderToModify] = React.useState<Order | null>(null);

  const STATUS_TABS: { label: string; value: OrderStatus | 'ALL' }[] = [
    { label: t('statusAll'), value: 'ALL' },
    { label: t('statusPending'), value: 'PENDING' },
    { label: t('statusConfirmed'), value: 'CONFIRMED' },
    { label: t('statusPreparing'), value: 'PREPARING' },
    { label: t('statusReady'), value: 'READY' },
    { label: t('statusCompleted'), value: 'COMPLETED' },
    { label: t('statusCancelled'), value: 'CANCELLED' },
  ];

  const startDate = params.startDate
    ? dayjs(params.startDate).toDate()
    : undefined;
  const endDate = params.endDate ? dayjs(params.endDate).toDate() : undefined;

  const { data: tables = [] } = useQuery<TableType[]>({
    queryKey: ['tables'],
    queryFn: () => tablesApi.getAll(),
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: [
      'orders',
      params.page,
      params.q,
      params.status,
      params.tableId,
      params.startDate,
      params.endDate,
    ],
    queryFn: () =>
      ordersApi.getAll({
        page: Number(params.page) || 1,
        limit: ITEMS_PER_PAGE,
        search: String(params.q || '') || undefined,
        status:
          params.status === 'ALL' ? undefined : (params.status as OrderStatus),
        tableId: String(params.tableId || '') || undefined,
        startDate: String(params.startDate || '') || undefined,
        endDate: String(params.endDate || '') || undefined,
      }),
    refetchInterval: 30000,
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

  const modifyMutation = useMutation({
    mutationFn: ({
      id,
      modifyData,
    }: {
      id: string;
      modifyData: { customerName?: string; note?: string };
    }) => ordersApi.modify(id, modifyData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast({
        title: t('modifySuccess'),
      });
      setModifyDialogOpen(false);
      setOrderToModify(null);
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

  const handleModifyClick = (order: Order) => {
    setOrderToModify(order);
    setModifyDialogOpen(true);
  };

  const handleModifySubmit = async (modifyData: {
    customerName?: string;
    note?: string;
  }) => {
    if (orderToModify) {
      await modifyMutation.mutateAsync({ id: orderToModify.id, modifyData });
    }
  };

  const handleAdvancedSearch = (searchParams: OrdersQueryParams) => {
    setParams({
      q: searchParams.search ?? '',
      status: (searchParams.status as OrderStatus) ?? 'ALL',
      tableId: searchParams.tableId ?? '',
      startDate: searchParams.startDate
        ? dayjs(searchParams.startDate).format('YYYY-MM-DD')
        : '',
      endDate: searchParams.endDate
        ? dayjs(searchParams.endDate).format('YYYY-MM-DD')
        : '',
      page: 1,
    });
  };

  const MAX_EXPORT_RECORDS = 5000;

  const handleExportCSV = async () => {
    setIsExporting(true);
    let url: string | null = null;
    try {
      const allOrders = await ordersApi.getAll({
        limit: MAX_EXPORT_RECORDS,
        search: String(params.q || '') || undefined,
        status:
          params.status === 'ALL' ? undefined : (params.status as OrderStatus),
        tableId: String(params.tableId || '') || undefined,
        startDate: String(params.startDate || '') || undefined,
        endDate: String(params.endDate || '') || undefined,
      });

      const ordersToExport = allOrders.data || [];

      // Validate empty data
      if (ordersToExport.length === 0) {
        toast({
          title: t('exportEmpty'),
          description: t('exportEmptyDescription'),
          variant: 'destructive',
        });
        return;
      }

      // Warn if data is truncated
      if (allOrders.meta?.total && allOrders.meta.total > MAX_EXPORT_RECORDS) {
        toast({
          title: t('exportTruncated'),
          description: t('exportTruncatedDescription', {
            exported: MAX_EXPORT_RECORDS.toString(),
            total: allOrders.meta.total.toString(),
          }),
        });
      }

      const headers = [
        t('orderNumber'),
        t('table'),
        t('customer'),
        t('items'),
        t('total'),
        t('status'),
        t('date'),
        t('note'),
      ];

      const rows = ordersToExport.map((order) => [
        order.orderNumber,
        order.table ? `${t('table')} ${order.table.number}` : '-',
        order.customerName || '-',
        order.items.length.toString(),
        order.total.toString(),
        getOrderStatusLabel(order.status, t),
        formatDate(order.createdAt),
        order.note || '-',
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map((row) =>
          row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','),
        ),
      ].join('\n');

      const BOM = '\uFEFF';
      const blob = new Blob([BOM + csvContent], {
        type: 'text/csv;charset=utf-8;',
      });

      url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `orders_${dayjs().format('YYYY-MM-DD_HH-mm')}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      toast({
        title: t('exportFailed'),
        description: translateError(err),
        variant: 'destructive',
      });
    } finally {
      if (url) URL.revokeObjectURL(url);
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">
          {statistics ? (
            <>
              {t('todayStats', {
                count: statistics.todayOrders.toString(),
                revenue: formatPrice(statistics.todayRevenue),
              })}
            </>
          ) : (
            `${total} ${t('subtitle')}`
          )}
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('searchPlaceholder')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            {t('refresh')}
          </Button>
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" asChild>
                  <Link href="/kitchen">
                    <ChefHat className="mr-2 h-4 w-4" />
                    {t('kitchenDisplay')}
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('kitchenDisplayTooltip')}</p>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button asChild>
                  <Link href="/orders/new">
                    <Plus className="mr-2 h-4 w-4" />
                    {t('addOrder')}
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('addOrderTooltip')}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {statistics && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    {t('statsPending')}
                  </p>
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
                  <p className="text-sm text-muted-foreground">
                    {t('statsPreparing')}
                  </p>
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
                  <p className="text-sm text-muted-foreground">
                    {t('statsReady')}
                  </p>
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
                    {t('statsCompleted')}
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

      <div className="flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => (
            <Button
              key={tab.value}
              variant={params.status === tab.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => setParams({ status: tab.value, page: 1 })}
            >
              {tab.label}
            </Button>
          ))}
          <Select
            value={String(params.tableId ?? '_')}
            onValueChange={(v) =>
              setParams({ tableId: v === '_' ? '' : v, page: 1 })
            }
          >
            <SelectTrigger className="h-10 w-[180px]">
              <SelectValue placeholder={t('allTables')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_">{t('allTables')}</SelectItem>
              {tables.map((table) => (
                <SelectItem key={table.id} value={table.id}>
                  {t('table')} {table.number}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <DateRangePicker
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={(date) => {
              setParams({
                startDate: date ? dayjs(date).format('YYYY-MM-DD') : '',
                page: 1,
              });
            }}
            onEndDateChange={(date) => {
              setParams({
                endDate: date ? dayjs(date).format('YYYY-MM-DD') : '',
                page: 1,
              });
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  onClick={() => setAdvancedSearchOpen(true)}
                >
                  <Filter className="mr-2 h-4 w-4" />
                  {t('advancedSearch')}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('advancedSearchTooltip')}</p>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  onClick={handleExportCSV}
                  disabled={isExporting || orders.length === 0}
                >
                  <Download className="mr-2 h-4 w-4" />
                  {isExporting ? t('exporting') : t('exportCsv')}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>
                  {orders.length === 0
                    ? t('exportEmptyTooltip')
                    : t('exportCsvTooltip')}
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-96 items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <ChefHat className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">
              {params.q ||
              params.status !== 'ALL' ||
              params.tableId ||
              params.startDate ||
              params.endDate
                ? t('noResults')
                : t('noOrders')}
            </p>
            <p className="text-muted-foreground">
              {params.q ||
              params.status !== 'ALL' ||
              params.tableId ||
              params.startDate ||
              params.endDate
                ? t('noResultsDesc')
                : t('noOrdersDesc')}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <TableComponent>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('orderNumber')}</TableHead>
                  <TableHead>{t('table')}</TableHead>
                  <TableHead>{t('customer')}</TableHead>
                  <TableHead>{t('items')}</TableHead>
                  <TableHead>{t('total')}</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead>{t('time')}</TableHead>
                  <TableHead className="text-right">{t('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">
                      {order.orderNumber}
                    </TableCell>
                    <TableCell>
                      {order.table
                        ? `${t('table')} ${order.table.number}`
                        : '-'}
                    </TableCell>
                    <TableCell>{order.customerName || '-'}</TableCell>
                    <TableCell>
                      {order.items.length} {t('itemsUnit')}
                    </TableCell>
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
                        {getOrderStatusLabel(order.status, t)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {formatDate(order.createdAt)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {getElapsedTime(order.createdAt, 'long')}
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
                            {t('viewDetails')}
                          </DropdownMenuItem>

                          {(order.status === 'PENDING' ||
                            order.status === 'CONFIRMED') && (
                            <DropdownMenuItem
                              onClick={() => handleModifyClick(order)}
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              {t('modifyOrder')}
                            </DropdownMenuItem>
                          )}

                          <DropdownMenuSeparator />

                          {order.status === 'PENDING' && (
                            <>
                              <DropdownMenuItem
                                onClick={() => confirmMutation.mutate(order.id)}
                                disabled={confirmMutation.isPending}
                              >
                                <Check className="mr-2 h-4 w-4" />
                                {t('confirm')}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-red-600"
                                onClick={() => handleCancelClick(order)}
                              >
                                <Ban className="mr-2 h-4 w-4" />
                                {t('cancel')}
                              </DropdownMenuItem>
                            </>
                          )}

                          {order.status === 'CONFIRMED' && (
                            <DropdownMenuItem
                              className="text-red-600"
                              onClick={() => handleCancelClick(order)}
                            >
                              <Ban className="mr-2 h-4 w-4" />
                              {t('cancel')}
                            </DropdownMenuItem>
                          )}

                          {order.status === 'READY' && (
                            <DropdownMenuItem
                              onClick={() => completeMutation.mutate(order.id)}
                              disabled={completeMutation.isPending}
                            >
                              <Check className="mr-2 h-4 w-4" />
                              {t('complete')}
                            </DropdownMenuItem>
                          )}

                          {order.status === 'COMPLETED' && (
                            <DropdownMenuItem
                              onClick={() =>
                                router.push(`/orders/${order.id}/payment`)
                              }
                            >
                              <CreditCard className="mr-2 h-4 w-4" />
                              {t('markPaid')}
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

          {totalPages > 1 && (
            <div className="flex justify-center pt-4">
              <Pagination
                currentPage={Number(params.page) || 1}
                totalPages={totalPages}
                onPageChange={(p) => setParams({ page: p })}
              />
            </div>
          )}
        </>
      )}

      <OrderDetailDialog
        open={detailDialogOpen}
        onClose={() => {
          setDetailDialogOpen(false);
          setSelectedOrder(null);
        }}
        order={selectedOrder}
      />

      <ConfirmDialog
        open={cancelDialogOpen}
        onClose={() => {
          setCancelDialogOpen(false);
          setOrderToCancel(null);
        }}
        onConfirm={handleConfirmCancel}
        title={t('cancelTitle')}
        description={t('cancelMessage', {
          orderNumber: orderToCancel?.orderNumber || '',
        })}
        confirmText={t('cancel')}
        variant="danger"
        isLoading={cancelMutation.isPending}
      />

      <AdvancedSearchDialog
        open={advancedSearchOpen}
        onOpenChange={setAdvancedSearchOpen}
        onSearch={handleAdvancedSearch}
        tables={tables}
      />

      <ModifyOrderDialog
        order={orderToModify}
        open={modifyDialogOpen}
        onOpenChange={setModifyDialogOpen}
        onModify={handleModifySubmit}
      />
    </div>
  );
}
