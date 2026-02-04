'use client';

import { useLocale, useTranslations } from 'next-intl';
import * as React from 'react';

import type { Order } from '@/lib/orders-api';
import type { Payment } from '@/lib/payments-api';
import { cn, formatDate, formatPrice } from '@/lib/utils';

interface OrderReceiptProps {
  order: Order;
  payments?: Payment[];
  className?: string;
}

export function OrderReceipt({
  order,
  payments = [],
  className,
}: OrderReceiptProps) {
  const locale = useLocale();
  const t = useTranslations('UI.receipt');

  const paidTotal = React.useMemo(() => {
    return payments.reduce((sum, p) => sum + Number(p.amount), 0);
  }, [payments]);

  const remaining = Math.max(0, Number(order.total) - paidTotal);

  return (
    <div
      className={cn(
        'rounded-md border bg-background p-4 text-sm',
        'print:border-0 print:p-0',
        className,
      )}
    >
      <div className="text-center space-y-1">
        <div className="text-base font-semibold">{t('title')}</div>
        <div className="text-xs text-muted-foreground">
          {t('orderNumber')}: {order.orderNumber}
        </div>
        <div className="text-xs text-muted-foreground">
          {t('createdAt')}: {formatDate(order.createdAt)}
        </div>
        {order.table ? (
          <div className="text-xs text-muted-foreground">
            {t('table')}: {order.table.number}
          </div>
        ) : null}
        {order.customerName ? (
          <div className="text-xs text-muted-foreground">
            {t('customer')}: {order.customerName}
          </div>
        ) : null}
        <div className="text-[11px] text-muted-foreground">
          {t('locale')}: {locale}
        </div>
      </div>

      <div className="my-4 border-t" />

      <div className="space-y-2">
        <div className="font-medium">{t('items')}</div>
        <div className="space-y-1">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="truncate font-medium">{item.menuItemName}</div>
                <div className="text-xs text-muted-foreground">
                  {t('qty')} {item.quantity} × {formatPrice(item.unitPrice)}
                </div>
                {item.note ? (
                  <div className="text-xs text-muted-foreground">
                    {t('note')}: {item.note}
                  </div>
                ) : null}
              </div>
              <div className="shrink-0 font-medium">
                {formatPrice(Number(item.totalPrice))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="my-4 border-t" />

      <div className="space-y-2">
        <div className="flex justify-between">
          <span>{t('subtotal')}</span>
          <span className="font-medium">{formatPrice(order.subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span>{t('tax')}</span>
          <span className="font-medium">{formatPrice(order.tax)}</span>
        </div>
        <div className="flex justify-between text-base font-semibold">
          <span>{t('total')}</span>
          <span>{formatPrice(order.total)}</span>
        </div>
      </div>

      {payments.length > 0 ? (
        <>
          <div className="my-4 border-t" />
          <div className="space-y-2">
            <div className="font-medium">{t('payments')}</div>
            <div className="space-y-1">
              {payments.map((p) => (
                <div key={p.id} className="flex justify-between gap-3">
                  <div className="min-w-0 truncate text-muted-foreground">
                    {t('paymentLine', {
                      method: p.method,
                      time: formatDate(p.paidAt),
                    })}
                  </div>
                  <div className="shrink-0 font-medium">
                    {formatPrice(Number(p.amount))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between">
              <span>{t('paidTotal')}</span>
              <span className="font-medium">{formatPrice(paidTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>{t('remaining')}</span>
              <span className="font-medium">{formatPrice(remaining)}</span>
            </div>
          </div>
        </>
      ) : null}

      {order.note ? (
        <>
          <div className="my-4 border-t" />
          <div className="text-xs text-muted-foreground">
            {t('orderNote')}: {order.note}
          </div>
        </>
      ) : null}

      <div className="mt-6 text-center text-xs text-muted-foreground">
        {t('footer')}
      </div>
    </div>
  );
}
