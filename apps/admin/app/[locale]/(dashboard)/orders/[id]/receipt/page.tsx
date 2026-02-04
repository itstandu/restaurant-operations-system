'use client';

import { useQuery } from '@tanstack/react-query';
import { Download, Printer } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import * as React from 'react';

import { OrderReceipt } from '@/components/receipt/order-receipt';
import { Button, Card, CardContent, Spinner } from '@/components/ui';
import { useErrorTranslation } from '@/hooks/useErrorTranslation';
import { ordersApi } from '@/lib/orders-api';
import { paymentsApi } from '@/lib/payments-api';

export default function OrderReceiptPage() {
  const params = useParams<{ id: string }>();
  const orderId = params.id;
  const t = useTranslations('UI.receipt');
  const tCommon = useTranslations('UI.common');
  const { translateError } = useErrorTranslation();

  const {
    data: order,
    isLoading: loadingOrder,
    error: orderError,
  } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => ordersApi.getById(orderId),
    enabled: !!orderId,
  });

  const {
    data: payments = [],
    isLoading: loadingPayments,
    error: paymentsError,
  } = useQuery({
    queryKey: ['payments-by-order', orderId],
    queryFn: () => paymentsApi.getByOrder(orderId),
    enabled: !!orderId,
  });

  const isLoading = loadingOrder || loadingPayments;
  const error = orderError ?? paymentsError;

  const handlePrint = () => window.print();
  const handleDownload = () => window.print();

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-10 text-sm text-destructive">
          {translateError(error)}
        </CardContent>
      </Card>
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
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/orders">{tCommon('back')}</Link>
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleDownload}>
            <Download className="mr-2 h-4 w-4" />
            {t('download')}
          </Button>
          <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            {t('print')}
          </Button>
        </div>
      </div>

      <OrderReceipt order={order} payments={payments} />
    </div>
  );
}
