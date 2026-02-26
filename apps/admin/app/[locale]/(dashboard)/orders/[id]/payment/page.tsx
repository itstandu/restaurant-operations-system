'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Calculator, CreditCard, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import * as React from 'react';

import { OrderReceipt } from '@/components/receipt/order-receipt';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Spinner,
  Textarea,
} from '@/components/ui';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/hooks/use-toast';
import { useErrorTranslation } from '@/hooks/useErrorTranslation';
import { ordersApi } from '@/lib/orders-api';
import { type PaymentMethod, paymentsApi } from '@/lib/payments-api';
import { formatPrice } from '@/lib/utils';

type SplitRow = {
  id: string;
  method: PaymentMethod;
  amount: number;
  note?: string;
  cashReceived?: number;
};

export default function OrderPaymentPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const orderId = params.id;
  const t = useTranslations('UI.paymentProcess');
  const tOrders = useTranslations('UI.orders');
  const { toast } = useToast();
  const { translateError } = useErrorTranslation();
  const queryClient = useQueryClient();

  const { data: order, isLoading: loadingOrder } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => ordersApi.getById(orderId),
    enabled: !!orderId,
  });

  const { data: existingPayments = [], isLoading: loadingPayments } = useQuery({
    queryKey: ['payments-by-order', orderId],
    queryFn: () => paymentsApi.getByOrder(orderId),
    enabled: !!orderId,
  });

  const alreadyPaid = React.useMemo(() => {
    return existingPayments.reduce((sum, p) => sum + Number(p.amount), 0);
  }, [existingPayments]);

  const total = Number(order?.total ?? 0);
  const remaining = Math.max(0, total - alreadyPaid);

  const [rows, setRows] = React.useState<SplitRow[]>([
    { id: crypto.randomUUID(), method: 'CASH', amount: remaining },
  ]);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  React.useEffect(() => {
    setRows((prev) => {
      if (!order?.id) return prev;
      if (prev.length !== 1) return prev;
      const first = prev[0];
      if (!first) {
        return [{ id: crypto.randomUUID(), method: 'CASH', amount: remaining }];
      }
      if (first.amount === remaining) return prev;
      return [{ ...first, amount: remaining }];
    });
  }, [order?.id, remaining]);

  const createPaymentMutation = useMutation({
    mutationFn: (data: {
      method: PaymentMethod;
      amount: number;
      note?: string;
      meta?: Record<string, unknown>;
    }) =>
      paymentsApi.create({
        orderId,
        method: data.method,
        amount: data.amount,
        note: data.note,
        meta: data.meta,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['order', orderId] }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['payments'] }),
        queryClient.invalidateQueries({
          queryKey: ['payments-by-order', orderId],
        }),
      ]);
    },
  });

  const processingTotal = rows.reduce(
    (sum, r) => sum + (Number(r.amount) || 0),
    0,
  );
  const changeForCash = (row: SplitRow) => {
    if (row.method !== 'CASH') return 0;
    const received = Number(row.cashReceived || 0);
    const amount = Number(row.amount || 0);
    return Math.max(0, received - amount);
  };

  const addSplitRow = () => {
    setRows((prev) => [
      ...prev,
      { id: crypto.randomUUID(), method: 'CASH', amount: 0 },
    ]);
  };

  const removeSplitRow = (id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const updateRow = (id: string, patch: Partial<SplitRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const handleSubmit = () => {
    if (!order) return;
    if (remaining <= 0) {
      toast({
        title: t('alreadyPaidTitle'),
        description: t('alreadyPaidDesc'),
      });
      return;
    }

    const validRows = rows
      .map((r) => ({ ...r, amount: Number(r.amount) }))
      .filter((r) => r.amount > 0);

    if (validRows.length === 0) {
      toast({
        title: t('invalidAmountTitle'),
        description: t('invalidAmountDesc'),
        variant: 'destructive',
      });
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmPayment = async () => {
    if (!order) return;
    const validRows = rows
      .map((r) => ({ ...r, amount: Number(r.amount) }))
      .filter((r) => r.amount > 0);

    try {
      for (const r of validRows) {
        const meta =
          r.method === 'CASH'
            ? {
                cashReceived: r.cashReceived
                  ? Number(r.cashReceived)
                  : undefined,
                change: changeForCash(r),
              }
            : undefined;

        await createPaymentMutation.mutateAsync({
          method: r.method,
          amount: r.amount,
          note: r.note,
          meta,
        });
      }

      toast({ title: t('successTitle'), description: t('successDesc') });
      router.push('/orders');
    } catch (err) {
      toast({
        title: t('failedTitle'),
        description: translateError(err),
        variant: 'destructive',
      });
    } finally {
      setConfirmOpen(false);
    }
  };

  const isLoading = loadingOrder || loadingPayments;

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!order) {
    return (
      <Card>
        <CardContent className="py-10">{t('orderNotFound')}</CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/orders">
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t('back')}
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-muted-foreground">
            {t('subtitle', { orderNumber: order.orderNumber })}
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5" />
              {t('splitTitle')}
            </CardTitle>
            <Button variant="outline" size="sm" onClick={addSplitRow}>
              <Plus className="mr-2 h-4 w-4" />
              {t('addSplit')}
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {rows.map((row) => (
              <div key={row.id} className="rounded-md border p-4 space-y-3">
                <div className="flex flex-col gap-3 md:flex-row md:items-end">
                  <div className="flex-1 space-y-2">
                    <Label>{t('method')}</Label>
                    <Select
                      value={row.method}
                      onValueChange={(v) =>
                        updateRow(row.id, {
                          method: v as PaymentMethod,
                        })
                      }
                    >
                      <SelectTrigger className="h-10 w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CASH">{t('methodCash')}</SelectItem>
                        <SelectItem value="CARD">{t('methodCard')}</SelectItem>
                        <SelectItem value="TRANSFER">
                          {t('methodTransfer')}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="w-full md:w-48 space-y-2">
                    <Label>{t('amount')}</Label>
                    <Input
                      type="number"
                      min={0}
                      value={row.amount}
                      onChange={(e) =>
                        updateRow(row.id, {
                          amount: Number(e.target.value || 0),
                        })
                      }
                    />
                  </div>

                  {row.method === 'CASH' && (
                    <div className="w-full md:w-52 space-y-2">
                      <Label>{t('cashReceived')}</Label>
                      <Input
                        type="number"
                        min={0}
                        value={row.cashReceived ?? ''}
                        onChange={(e) =>
                          updateRow(row.id, {
                            cashReceived: Number(e.target.value || 0),
                          })
                        }
                      />
                      <div className="text-xs text-muted-foreground">
                        {t('change')}: {formatPrice(changeForCash(row))}
                      </div>
                    </div>
                  )}

                  {rows.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeSplitRow(row.id)}
                      className="text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>{t('note')}</Label>
                  <Textarea
                    rows={2}
                    value={row.note ?? ''}
                    onChange={(e) =>
                      updateRow(row.id, { note: e.target.value })
                    }
                    placeholder={t('notePlaceholder')}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              {t('summaryTitle')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span>{tOrders('subtotal')}</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>{tOrders('tax')}</span>
              <span>{formatPrice(order.tax)}</span>
            </div>
            <Separator />
            <div className="flex justify-between font-semibold">
              <span>{tOrders('total')}</span>
              <span>{formatPrice(order.total)}</span>
            </div>
            <div className="flex justify-between">
              <span>{t('alreadyPaid')}</span>
              <span>{formatPrice(alreadyPaid)}</span>
            </div>
            <div className="flex justify-between">
              <span>{t('remaining')}</span>
              <span className="font-medium">{formatPrice(remaining)}</span>
            </div>
            <Separator />
            <div className="flex justify-between">
              <span>{t('processing')}</span>
              <span>{formatPrice(processingTotal)}</span>
            </div>

            <Button
              className="w-full"
              onClick={handleSubmit}
              disabled={createPaymentMutation.isPending}
            >
              {createPaymentMutation.isPending ? (
                <Spinner className="mr-2 h-4 w-4" />
              ) : null}
              {t('confirmPayment')}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('receiptPreview')}</CardTitle>
        </CardHeader>
        <CardContent>
          <OrderReceipt order={order} payments={existingPayments} />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmPayment}
        title={t('confirmTitle')}
        description={t('confirmDesc', {
          amount: formatPrice(processingTotal),
          orderNumber: order.orderNumber,
        })}
        confirmText={t('confirmYes')}
        cancelText={t('confirmNo')}
        isLoading={createPaymentMutation.isPending}
      />
    </div>
  );
}
