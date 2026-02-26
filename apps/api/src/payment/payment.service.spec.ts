/* global describe, it, expect, jest */
import dayjs from 'dayjs';

import { EventsService } from '../events';
import { OrderStatus, PaymentMethod, Prisma } from '../generated/prisma/client';

import { PaymentService } from './payment.service';

function makeTx() {
  return {
    payment: {
      aggregate: jest.fn(),
      create: jest.fn(),
    },
    order: {
      update: jest.fn(),
    },
    orderStatusHistory: {
      create: jest.fn(),
    },
  };
}

const mockEventsService: Pick<
  EventsService,
  'emitPaymentCreated' | 'emitPaymentCompleted'
> = {
  emitPaymentCreated: jest.fn(),
  emitPaymentCompleted: jest.fn(),
};

describe('PaymentService', () => {
  it('marks order PAID when total covered', async () => {
    const tx = makeTx();

    const prismaMock = {
      order: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'order-1',
          status: OrderStatus.COMPLETED,
          total: new Prisma.Decimal(100),
          cancelledAt: null,
        }),
      },
      $transaction: jest.fn(async (cb: any) => cb(tx)),
    } as any;

    tx.payment.aggregate
      .mockResolvedValueOnce({ _sum: { amount: new Prisma.Decimal(0) } })
      .mockResolvedValueOnce({ _sum: { amount: new Prisma.Decimal(100) } });

    tx.payment.create.mockResolvedValue({
      id: 'pay-1',
      tenantId: 'tenant-1',
      orderId: 'order-1',
      method: PaymentMethod.CASH,
      amount: new Prisma.Decimal(100),
      paidAt: dayjs().toDate(),
      createdAt: dayjs().toDate(),
      updatedAt: dayjs().toDate(),
      order: { orderNumber: 'ORD-001' },
    });

    const service = new PaymentService(
      prismaMock,
      mockEventsService as unknown as EventsService,
    );

    await service.createManualPayment(
      'tenant-1',
      { orderId: 'order-1', method: PaymentMethod.CASH, amount: 100 },
      'user-1',
    );

    expect(tx.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'order-1' },
        data: expect.objectContaining({
          status: OrderStatus.PAID,
        }),
      }),
    );
    expect(tx.orderStatusHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          fromStatus: OrderStatus.COMPLETED,
          toStatus: OrderStatus.PAID,
          changedBy: 'user-1',
        }),
      }),
    );
  });
});
