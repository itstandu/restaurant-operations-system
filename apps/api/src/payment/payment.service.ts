import { Injectable } from '@nestjs/common';

import { MESSAGE_KEYS } from '../common/constants/message-keys';
import {
  AppBadRequestException,
  AppNotFoundException,
} from '../common/exceptions/app.exception';
import { PaginatedResult } from '../common/types/pagination.types';
import { EventsService } from '../events';
import { OrderStatus, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma';

import { CreatePaymentDto, PaymentPaginationQueryDto } from './dto';

@Injectable()
export class PaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
  ) {}

  async createManualPayment(
    tenantId: string,
    dto: CreatePaymentDto,
    userId?: string,
  ) {
    if (!tenantId) {
      throw new AppBadRequestException(MESSAGE_KEYS.TENANT_REQUIRED);
    }

    if (!dto.amount || dto.amount <= 0) {
      throw new AppBadRequestException(MESSAGE_KEYS.PAYMENT_INVALID_AMOUNT);
    }

    const order = await this.prisma.order.findFirst({
      where: { id: dto.orderId, tenantId },
      select: { id: true, status: true, total: true, cancelledAt: true },
    });

    if (!order) {
      throw new AppNotFoundException(MESSAGE_KEYS.PAYMENT_ORDER_NOT_FOUND, {
        orderId: dto.orderId,
      });
    }

    if (order.cancelledAt || order.status === OrderStatus.CANCELLED) {
      throw new AppBadRequestException(MESSAGE_KEYS.ORDER_ALREADY_CANCELLED, {
        orderId: dto.orderId,
      });
    }

    if (
      order.status !== OrderStatus.COMPLETED &&
      order.status !== OrderStatus.PAID
    ) {
      throw new AppBadRequestException(
        MESSAGE_KEYS.PAYMENT_ORDER_NOT_COMPLETED,
        {
          orderStatus: order.status,
        },
      );
    }

    const amount = new Prisma.Decimal(dto.amount);

    const result = await this.prisma.$transaction(async (tx) => {
      const paidAgg = await tx.payment.aggregate({
        where: { tenantId, orderId: order.id },
        _sum: { amount: true },
      });
      const alreadyPaid = paidAgg._sum.amount ?? new Prisma.Decimal(0);

      const total = order.total;
      const remaining = new Prisma.Decimal(total).minus(alreadyPaid);

      if (order.status === OrderStatus.PAID && remaining.lte(0)) {
        throw new AppBadRequestException(
          MESSAGE_KEYS.PAYMENT_ORDER_ALREADY_PAID,
          {
            orderId: order.id,
          },
        );
      }

      const payment = await tx.payment.create({
        data: {
          tenantId,
          orderId: order.id,
          method: dto.method,
          amount,
          note: dto.note,
          meta: (dto.meta ?? undefined) as object | undefined,
          createdBy: userId,
          paidAt: new Date(),
        },
        include: {
          order: {
            include: {
              table: true,
              items: {
                include: { menuItem: true },
              },
            },
          },
        },
      });

      const newPaidAgg = await tx.payment.aggregate({
        where: { tenantId, orderId: order.id },
        _sum: { amount: true },
      });
      const newPaid = newPaidAgg._sum.amount ?? new Prisma.Decimal(0);
      const newRemaining = new Prisma.Decimal(total).minus(newPaid);

      if (order.status === OrderStatus.COMPLETED && newRemaining.lte(0)) {
        await tx.order.update({
          where: { id: order.id },
          data: { status: OrderStatus.PAID, paidAt: new Date() },
        });
        await tx.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: OrderStatus.COMPLETED,
            toStatus: OrderStatus.PAID,
            changedBy: userId,
            note: 'Payment processed',
          },
        });
      }

      return { payment, orderFullyPaid: newRemaining.lte(0) };
    });

    // Emit real-time events after transaction commits
    this.eventsService.emitPaymentCreated({
      id: result.payment.id,
      orderId: result.payment.orderId,
      orderNumber: result.payment.order.orderNumber,
      tenantId: result.payment.tenantId,
      amount: Number(result.payment.amount),
      method: result.payment.method,
      status: result.orderFullyPaid ? 'completed' : 'partial',
    });

    if (result.orderFullyPaid) {
      this.eventsService.emitPaymentCompleted({
        id: result.payment.id,
        orderId: result.payment.orderId,
        orderNumber: result.payment.order.orderNumber,
        tenantId: result.payment.tenantId,
        amount: Number(result.payment.amount),
        method: result.payment.method,
        status: 'completed',
      });
    }

    return result.payment;
  }

  async getPaymentsByOrder(orderId: string, tenantId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, tenantId },
      select: { id: true },
    });
    if (!order) {
      throw new AppNotFoundException(MESSAGE_KEYS.ORDER_NOT_FOUND, { orderId });
    }

    return this.prisma.payment.findMany({
      where: { tenantId, orderId },
      orderBy: { paidAt: 'desc' },
    });
  }

  async findAll(
    tenantId: string,
    query?: PaymentPaginationQueryDto,
  ): Promise<PaginatedResult<unknown>> {
    const page = query?.page ?? 1;
    const limit = query?.limit ?? 10;
    const skip = (page - 1) * limit;
    const search = query?.search?.trim();

    const where: Prisma.PaymentWhereInput = {
      tenantId,
      ...(query?.method && { method: query.method }),
      ...(query?.startDate && {
        paidAt: { gte: new Date(query.startDate) },
      }),
      ...(query?.endDate && {
        paidAt: {
          ...(query?.startDate && { gte: new Date(query.startDate) }),
          lte: new Date(query.endDate),
        },
      }),
      ...(search && {
        OR: [
          { order: { orderNumber: { contains: search, mode: 'insensitive' } } },
          { note: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [payments, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        include: {
          order: { include: { table: true } },
        },
        orderBy: { paidAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.payment.count({ where }),
    ]);

    return {
      data: payments,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getDailySummary(tenantId: string, date?: string) {
    const d = date ? new Date(date) : new Date();
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth();
    const day = d.getUTCDate();
    const start = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
    const end = new Date(Date.UTC(year, month, day, 23, 59, 59, 999));

    const [count, sum] = await Promise.all([
      this.prisma.payment.count({
        where: { tenantId, paidAt: { gte: start, lte: end } },
      }),
      this.prisma.payment.aggregate({
        where: { tenantId, paidAt: { gte: start, lte: end } },
        _sum: { amount: true },
      }),
    ]);

    return {
      date: start.toISOString().slice(0, 10),
      paymentCount: count,
      totalAmount: sum._sum.amount ?? 0,
    };
  }
}
