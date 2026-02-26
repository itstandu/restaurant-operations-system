'use client';

import { useQuery } from '@tanstack/react-query';
import { CreditCard, Filter, RefreshCw, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import * as React from 'react';

import {
  Button,
  Card,
  CardContent,
  DateRangePicker,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import { useErrorTranslation } from '@/hooks/useErrorTranslation';
import { type PaymentMethod, paymentsApi } from '@/lib/payments-api';
import { paymentsParamsParser } from '@/lib/query-params';
import { cn, formatDate, formatPrice } from '@/lib/utils';
import dayjs from '@/utils/dayjs';

const ITEMS_PER_PAGE = 10;

export default function PaymentsPage() {
  const t = useTranslations('UI.payments');
  const tCommon = useTranslations('UI.common');
  const { translateError } = useErrorTranslation();

  const [params, setParams] = useQueryParams(paymentsParamsParser);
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

  const [advancedFilterOpen, setAdvancedFilterOpen] = React.useState(false);

  const { data: summary } = useQuery({
    queryKey: ['payments-summary', dayjs().format('YYYY-MM-DD')],
    queryFn: () => paymentsApi.getDailySummary(),
  });

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [
      'payments',
      params.page,
      params.q,
      params.method,
      params.startDate,
      params.endDate,
    ],
    queryFn: () =>
      paymentsApi.getAll({
        page: Number(params.page) || 1,
        limit: ITEMS_PER_PAGE,
        search: String(params.q || '') || undefined,
        method: (String(params.method || '') || undefined) as
          | PaymentMethod
          | undefined,
        startDate: String(params.startDate || '') || undefined,
        endDate: String(params.endDate || '') || undefined,
      }),
  });

  const payments = data?.data ?? [];
  const totalPages = data?.meta?.totalPages ?? 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">
          {summary
            ? t('todaySummary', {
                count: summary.paymentCount.toString(),
                total: formatPrice(summary.totalAmount),
              })
            : t('subtitle')}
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
        <Button variant="outline" onClick={() => refetch()}>
          <RefreshCw className="mr-2 h-4 w-4" />
          {tCommon('refresh')}
        </Button>
      </div>

      <div className="flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={String(params.method ?? '_')}
            onValueChange={(v) =>
              setParams({
                method: (v === '_' ? '' : v) as PaymentMethod | '',
                page: 1,
              })
            }
          >
            <SelectTrigger className="h-10 w-[180px]">
              <SelectValue placeholder={t('allMethods')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_">{t('allMethods')}</SelectItem>
              <SelectItem value="CASH">{t('methodCash')}</SelectItem>
              <SelectItem value="CARD">{t('methodCard')}</SelectItem>
              <SelectItem value="TRANSFER">{t('methodTransfer')}</SelectItem>
            </SelectContent>
          </Select>

          <DateRangePicker
            startDate={
              params.startDate ? dayjs(params.startDate).toDate() : undefined
            }
            endDate={
              params.endDate ? dayjs(params.endDate).toDate() : undefined
            }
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
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setAdvancedFilterOpen(true)}>
            <Filter className="mr-2 h-4 w-4" />
            {tCommon('advancedSearch')}
          </Button>
        </div>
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
      ) : payments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CreditCard className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">{t('noPayments')}</p>
            <p className="text-muted-foreground">{t('noPaymentsDesc')}</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('orderNumber')}</TableHead>
                  <TableHead>{t('method')}</TableHead>
                  <TableHead className="text-right">{t('amount')}</TableHead>
                  <TableHead>{t('time')}</TableHead>
                  <TableHead>{t('note')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">
                      {p.order?.orderNumber ?? '-'}
                    </TableCell>
                    <TableCell>
                      {p.method === 'CASH'
                        ? t('methodCash')
                        : p.method === 'CARD'
                          ? t('methodCard')
                          : t('methodTransfer')}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatPrice(p.amount)}
                    </TableCell>
                    <TableCell>{formatDate(p.paidAt)}</TableCell>
                    <TableCell className="max-w-[260px] truncate">
                      {p.note || '-'}
                    </TableCell>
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
      <Dialog open={advancedFilterOpen} onOpenChange={setAdvancedFilterOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{tCommon('advancedSearch')}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {t('advancedFilterComingSoon')}
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
