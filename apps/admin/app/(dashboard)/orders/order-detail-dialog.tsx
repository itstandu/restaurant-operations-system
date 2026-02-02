'use client';

import { useQuery } from '@tanstack/react-query';
import { Clock, Package } from 'lucide-react';
import * as React from 'react';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  type Order,
  type OrderItemStatus,
  ordersApi,
  type OrderStatus,
} from '@/lib/orders-api';
import { cn } from '@/lib/utils';

interface OrderDetailDialogProps {
  open: boolean;
  onClose: () => void;
  order: Order | null;
}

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

const ITEM_STATUS_COLORS: Record<OrderItemStatus, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  PREPARING: 'bg-orange-100 text-orange-800',
  READY: 'bg-green-100 text-green-800',
  SERVED: 'bg-gray-100 text-gray-800',
};

const ITEM_STATUS_LABELS: Record<OrderItemStatus, string> = {
  PENDING: 'Chờ',
  PREPARING: 'Đang làm',
  READY: 'Sẵn sàng',
  SERVED: 'Đã phục vụ',
};

export function OrderDetailDialog({
  open,
  onClose,
  order,
}: OrderDetailDialogProps) {
  const { data: orderDetail, isLoading } = useQuery({
    queryKey: ['order', order?.id],
    queryFn: () => (order ? ordersApi.getById(order.id) : null),
    enabled: !!order?.id && open,
  });

  const currentOrder = orderDetail || order;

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

  if (!currentOrder) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Chi tiết đơn hàng #{currentOrder.orderNumber}</span>
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                STATUS_COLORS[currentOrder.status],
              )}
            >
              {STATUS_LABELS[currentOrder.status]}
            </span>
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Spinner />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Order Info */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Bàn</p>
                <p className="font-medium">
                  {currentOrder.table
                    ? `Bàn ${currentOrder.table.number}`
                    : 'Mang đi'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Khách hàng</p>
                <p className="font-medium">
                  {currentOrder.customerName || '-'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Thời gian tạo</p>
                <p className="font-medium">
                  {formatDate(currentOrder.createdAt)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Ghi chú</p>
                <p className="font-medium">{currentOrder.note || '-'}</p>
              </div>
            </div>

            <Separator />

            {/* Order Items */}
            <div>
              <h3 className="mb-3 font-semibold flex items-center gap-2">
                <Package className="h-4 w-4" />
                Các món trong đơn ({currentOrder.items.length} món)
              </h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Món</TableHead>
                    <TableHead className="text-center">SL</TableHead>
                    <TableHead className="text-right">Đơn giá</TableHead>
                    <TableHead className="text-right">Thành tiền</TableHead>
                    <TableHead className="text-center">Trạng thái</TableHead>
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
                              Ghi chú: {item.note}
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
                          {ITEM_STATUS_LABELS[item.status]}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <Separator />

            {/* Order Totals */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Tạm tính</span>
                <span>{formatPrice(currentOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Thuế</span>
                <span>{formatPrice(currentOrder.tax)}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-semibold">
                <span>Tổng cộng</span>
                <span>{formatPrice(currentOrder.total)}</span>
              </div>
            </div>

            {/* Status History */}
            {currentOrder.statusHistory &&
              currentOrder.statusHistory.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <h3 className="mb-3 font-semibold flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Lịch sử trạng thái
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
                                {STATUS_LABELS[history.fromStatus]} →{' '}
                                <span className="font-medium">
                                  {STATUS_LABELS[history.toStatus]}
                                </span>
                              </span>
                            ) : (
                              <span className="font-medium">
                                {STATUS_LABELS[history.toStatus]}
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
