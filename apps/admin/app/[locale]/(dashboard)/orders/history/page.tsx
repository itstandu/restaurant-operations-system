'use client';

import { useQuery } from '@tanstack/react-query';
import { Download, History, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import * as React from 'react';

import {
  Button,
  Card,
  CardContent,
  DateRangePicker,
  Input,
  Pagination,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { useLatest } from '@/hooks/use-latest';
import { useQueryParams } from '@/hooks/use-query-params';
import { useToast } from '@/hooks/use-toast';
import { useErrorTranslation } from '@/hooks/useErrorTranslation';
import { getOrderStatusLabel, STATUS_COLORS } from '@/lib/order-constants';
import { type Order, ordersApi, type OrderStatus } from '@/lib/orders-api';
import { orderHistoryParamsParser } from '@/lib/query-params';
import { cn, formatDate, formatPrice } from '@/lib/utils';
import dayjs from '@/utils/dayjs';

const ITEMS_PER_PAGE = 10;

export default function OrderHistoryPage() {
  const { toast } = useToast();
  const { translateError } = useErrorTranslation();
  const t = useTranslations('UI.orderHistory');
  const tOrders = useTranslations('UI.orders');

  const [params, setParams] = useQueryParams(orderHistoryParamsParser);
  const setParamsRef = useLatest(setParams);

  const [searchInput, setSearchInput] = React.useState(params.q);
  React.useEffect(() => setSearchInput(params.q), [params.q]);
  React.useEffect(() => {
    const id = setTimeout(
      () => setParamsRef.current({ q: searchInput, page: 1 }),
      300,
    );
    return () => clearTimeout(id);
  }, [searchInput, setParamsRef]);

  const [isExporting, setIsExporting] = React.useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [
      'order-history',
      params.page,
      params.q,
      params.status,
      params.startDate,
      params.endDate,
    ],
    queryFn: () =>
      ordersApi.getHistoryList({
        page: Number(params.page) || 1,
        limit: ITEMS_PER_PAGE,
        search: String(params.q || '') || undefined,
        status:
          params.status === 'ALL' ? undefined : (params.status as OrderStatus),
        startDate: String(params.startDate || '') || undefined,
        endDate: String(params.endDate || '') || undefined,
      }),
  });

  const orders = data?.data ?? [];
  const totalPages = data?.meta?.totalPages ?? 1;

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      const allOrders = await ordersApi.getHistoryList({
        limit: 2000,
        search: String(params.q || '') || undefined,
        status:
          params.status === 'ALL' ? undefined : (params.status as OrderStatus),
        startDate: String(params.startDate || '') || undefined,
        endDate: String(params.endDate || '') || undefined,
      });

      const rows = (allOrders.data ?? []).map((o: Order) => [
        o.orderNumber,
        o.table ? `${tOrders('table')} ${o.table.number}` : '-',
        o.customerName || '-',
        o.items.length.toString(),
        o.total.toString(),
        o.status,
        formatDate(o.createdAt),
      ]);

      const headers = [
        tOrders('orderNumber'),
        tOrders('table'),
        tOrders('customer'),
        tOrders('items'),
        tOrders('total'),
        tOrders('status'),
        'Date',
      ];

      const csvContent = [
        headers.join(','),
        ...rows.map((row) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','),
        ),
      ].join('\n');

      const BOM = '\uFEFF';
      const blob = new Blob([BOM + csvContent], {
        type: 'text/csv;charset=utf-8;',
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `order_history_${dayjs().format('YYYY-MM-DD_HH-mm')}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      toast({
        title: t('exportFailed'),
        description: translateError(err),
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-muted-foreground">{t('subtitle')}</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleExportCSV}
            disabled={isExporting || orders.length === 0}
          >
            <Download className="mr-2 h-4 w-4" />
            {isExporting ? t('exporting') : t('exportCsv')}
          </Button>
          <Button variant="outline" onClick={() => refetch()}>
            {t('refresh')}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('searchPlaceholder')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select
          value={String(params.status ?? '')}
          onValueChange={(v) =>
            setParams({
              status: (v ?? 'ALL') as OrderStatus | 'ALL',
              page: 1,
            })
          }
        >
          <SelectTrigger className="h-10 w-[160px]">
            <SelectValue placeholder={t('statusAll')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('statusAll')}</SelectItem>
            <SelectItem value="COMPLETED">
              {tOrders('statusCompleted')}
            </SelectItem>
            <SelectItem value="PAID">{tOrders('statusPaid')}</SelectItem>
            <SelectItem value="CANCELLED">
              {tOrders('statusCancelled')}
            </SelectItem>
          </SelectContent>
        </Select>

        <DateRangePicker
          startDate={
            params.startDate ? dayjs(params.startDate).toDate() : undefined
          }
          endDate={params.endDate ? dayjs(params.endDate).toDate() : undefined}
          onStartDateChange={(date) =>
            setParams({
              startDate: date ? dayjs(date).format('YYYY-MM-DD') : '',
              page: 1,
            })
          }
          onEndDateChange={(date) =>
            setParams({
              endDate: date ? dayjs(date).format('YYYY-MM-DD') : '',
              page: 1,
            })
          }
        />
      </div>

      {isLoading ? (
        <div className="flex h-96 items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : error ? (
        <Card>
          <CardContent className="py-10">
            <div className={cn('text-sm text-destructive')}>
              {translateError(error)}
            </div>
          </CardContent>
        </Card>
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <History className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">{t('noOrders')}</p>
            <p className="text-muted-foreground">{t('noOrdersDesc')}</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tOrders('orderNumber')}</TableHead>
                  <TableHead>{tOrders('table')}</TableHead>
                  <TableHead>{tOrders('customer')}</TableHead>
                  <TableHead className="text-right">
                    {tOrders('total')}
                  </TableHead>
                  <TableHead>{tOrders('status')}</TableHead>
                  <TableHead>{tOrders('time')}</TableHead>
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
                        ? `${tOrders('table')} ${order.table.number}`
                        : '-'}
                    </TableCell>
                    <TableCell>{order.customerName || '-'}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatPrice(order.total)}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                          STATUS_COLORS[order.status],
                        )}
                      >
                        {getOrderStatusLabel(order.status, tOrders)}
                      </span>
                    </TableCell>
                    <TableCell>{formatDate(order.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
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
    </div>
  );
}
