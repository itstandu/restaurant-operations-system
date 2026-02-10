'use client';

import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { CreditCard, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import * as React from 'react';

import {
  Button,
  Card,
  CardContent,
  DateRangePicker,
  Input,
  Pagination,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { useErrorTranslation } from '@/hooks/useErrorTranslation';
import { type PaymentMethod, paymentsApi } from '@/lib/payments-api';
import { cn, formatDate, formatPrice } from '@/lib/utils';

const ITEMS_PER_PAGE = 10;

export default function PaymentsPage() {
  const t = useTranslations('UI.payments');
  const { translateError } = useErrorTranslation();

  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [method, setMethod] = React.useState<PaymentMethod | ''>('');
  const [startDate, setStartDate] = React.useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = React.useState<Date | undefined>(undefined);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: summary } = useQuery({
    queryKey: ['payments-summary', dayjs().format('YYYY-MM-DD')],
    queryFn: () => paymentsApi.getDailySummary(),
  });

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [
      'payments',
      page,
      debouncedSearch,
      method,
      startDate?.toISOString(),
      endDate?.toISOString(),
    ],
    queryFn: () =>
      paymentsApi.getAll({
        page,
        limit: ITEMS_PER_PAGE,
        search: debouncedSearch || undefined,
        method: method || undefined,
        startDate: startDate
          ? dayjs(startDate).format('YYYY-MM-DD')
          : undefined,
        endDate: endDate ? dayjs(endDate).format('YYYY-MM-DD') : undefined,
      }),
  });

  const payments = data?.data ?? [];
  const totalPages = data?.meta?.totalPages ?? 1;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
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
        <Button variant="outline" onClick={() => refetch()}>
          {t('refresh')}
        </Button>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <select
          value={method}
          onChange={(e) => {
            setMethod(e.target.value as PaymentMethod | '');
            setPage(1);
          }}
          className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">{t('allMethods')}</option>
          <option value="CASH">{t('methodCash')}</option>
          <option value="CARD">{t('methodCard')}</option>
          <option value="TRANSFER">{t('methodTransfer')}</option>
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
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
