'use client';

import { useQuery } from '@tanstack/react-query';
import { Clock, Package, Printer } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import * as React from 'react';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  getOrderItemStatusLabel,
  getOrderStatusLabel,
  ITEM_STATUS_COLORS,
  STATUS_COLORS,
} from '@/lib/order-constants';
import { type Order, ordersApi } from '@/lib/orders-api';
import { cn, formatDate, formatPrice } from '@/lib/utils';

interface OrderDetailDialogProps {
  open: boolean;
  onClose: () => void;
  order: Order | null;
}

export function OrderDetailDialog({
  open,
  onClose,
  order,
}: OrderDetailDialogProps) {
  const t = useTranslations('UI.orders');
  const { data: orderDetail, isLoading } = useQuery({
    queryKey: ['order', order?.id],
    queryFn: () => (order ? ordersApi.getById(order.id) : null),
    enabled: !!order?.id && open,
  });

  const currentOrder = orderDetail || order;

  if (!currentOrder) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>
              {t('detailTitle', { orderNumber: currentOrder.orderNumber })}
            </span>
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                STATUS_COLORS[currentOrder.status],
              )}
            >
              {getOrderStatusLabel(currentOrder.status, t)}
            </span>
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Spinner />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex justify-end">
              <Button variant="outline" asChild>
                <Link href={`/orders/${currentOrder.id}/receipt`}>
                  <Printer className="mr-2 h-4 w-4" />
                  {t('printReceipt')}
                </Link>
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">{t('table')}</p>
                <p className="font-medium">
                  {currentOrder.table
                    ? `${t('table')} ${currentOrder.table.number}`
                    : t('takeaway')}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">{t('customer')}</p>
                <p className="font-medium">
                  {currentOrder.customerName || '-'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">{t('createdAt')}</p>
                <p className="font-medium">
                  {formatDate(currentOrder.createdAt)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">{t('note')}</p>
                <p className="font-medium">{currentOrder.note || '-'}</p>
              </div>
            </div>

            <Separator />

            <div>
              <h3 className="mb-3 font-semibold flex items-center gap-2">
                <Package className="h-4 w-4" />
                {t('itemsTitle', {
                  count: currentOrder.items.length.toString(),
                })}
              </h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('item')}</TableHead>
                    <TableHead className="text-center">
                      {t('quantity')}
                    </TableHead>
                    <TableHead className="text-right">
                      {t('unitPrice')}
                    </TableHead>
                    <TableHead className="text-right">
                      {t('lineTotal')}
                    </TableHead>
                    <TableHead className="text-center">
                      {t('itemStatus')}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {currentOrder.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{item.menuItemName}</p>
                          {item.note && (
                            <p className="text-xs text-muted-foreground">
                              {t('note')}: {item.note}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatPrice(item.unitPrice)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatPrice(item.totalPrice)}
                      </TableCell>
                      <TableCell className="text-center">
                        <span
                          className={cn(
                            'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                            ITEM_STATUS_COLORS[item.status],
                          )}
                        >
                          {getOrderItemStatusLabel(item.status, t)}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <Separator />

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>{t('subtotal')}</span>
                <span>{formatPrice(currentOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>{t('tax')}</span>
                <span>{formatPrice(currentOrder.tax)}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-semibold">
                <span>{t('total')}</span>
                <span>{formatPrice(currentOrder.total)}</span>
              </div>
            </div>

            {currentOrder.statusHistory &&
              currentOrder.statusHistory.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <h3 className="mb-3 font-semibold flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      {t('statusHistory')}
                    </h3>
                    <div className="space-y-2">
                      {currentOrder.statusHistory.map((history) => (
                        <div
                          key={history.id}
                          className="flex items-center gap-4 text-sm"
                        >
                          <div className="w-36 text-muted-foreground">
                            {formatDate(history.createdAt)}
                          </div>
                          <div className="flex-1">
                            {history.fromStatus ? (
                              <span>
                                {getOrderStatusLabel(history.fromStatus, t)} →{' '}
                                <span className="font-medium">
                                  {getOrderStatusLabel(history.toStatus, t)}
                                </span>
                              </span>
                            ) : (
                              <span className="font-medium">
                                {getOrderStatusLabel(history.toStatus, t)}
                              </span>
                            )}
                            {history.note && (
                              <span className="ml-2 text-muted-foreground">
                                ({history.note})
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
