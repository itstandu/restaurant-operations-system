import { Injectable } from '@nestjs/common';

import { MESSAGE_KEYS } from '../common/constants/message-keys';
import {
  AppBadRequestException,
  AppNotFoundException,
} from '../common/exceptions/app.exception';
import { EventsService } from '../events';
import { OrderStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma';

import { CancelOrderDto } from './dto';

@Injectable()
export class OrderStateMachineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
  ) {}

  private readonly validTransitions: Record<OrderStatus, OrderStatus[]> = {
    [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
    [OrderStatus.CONFIRMED]: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
    [OrderStatus.PREPARING]: [OrderStatus.READY],
    [OrderStatus.READY]: [OrderStatus.COMPLETED],
    [OrderStatus.COMPLETED]: [OrderStatus.PAID],
    [OrderStatus.PAID]: [],
    [OrderStatus.CANCELLED]: [],
  };

  isValidTransition(from: OrderStatus, to: OrderStatus): boolean {
    return this.validTransitions[from]?.includes(to) ?? false;
  }

  getAvailableTransitions(currentStatus: OrderStatus): OrderStatus[] {
    return this.validTransitions[currentStatus] ?? [];
  }

  private ensureOrderStatus(
    order: { status: OrderStatus },
    expectedStatus: OrderStatus,
  ) {
    if (order.status !== expectedStatus) {
      throw new AppBadRequestException(
        MESSAGE_KEYS.ORDER_INVALID_STATUS_TRANSITION,
        {
          currentStatus: order.status,
          expectedStatus,
        },
      );
    }
  }

  async confirmOrder(orderId: string, tenantId: string, userId?: string) {
    const order = await this.findOrder(orderId, tenantId);
    this.ensureOrderStatus(order, OrderStatus.PENDING);

    return this.transitionOrder(
      orderId,
      OrderStatus.PENDING,
      OrderStatus.CONFIRMED,
      userId,
      'Order confirmed',
    );
  }

  private canCancelOrder(status: OrderStatus): boolean {
    return status === OrderStatus.PENDING || status === OrderStatus.CONFIRMED;
  }

  async cancelOrder(
    orderId: string,
    tenantId: string,
    dto?: CancelOrderDto,
    userId?: string,
  ) {
    const order = await this.findOrder(orderId, tenantId);

    if (!this.canCancelOrder(order.status)) {
      throw new AppBadRequestException(
        MESSAGE_KEYS.ORDER_INVALID_STATUS_TRANSITION,
        {
          currentStatus: order.status,
        },
      );
    }

    return this.transitionOrder(
      orderId,
      order.status,
      OrderStatus.CANCELLED,
      userId,
      dto?.reason || 'Order cancelled',
    );
  }

  async startPreparing(orderId: string, tenantId: string, userId?: string) {
    const order = await this.findOrder(orderId, tenantId);
    this.ensureOrderStatus(order, OrderStatus.CONFIRMED);

    return this.transitionOrder(
      orderId,
      OrderStatus.CONFIRMED,
      OrderStatus.PREPARING,
      userId,
      'Order is being prepared',
    );
  }

  async markReady(orderId: string, tenantId: string, userId?: string) {
    const order = await this.findOrder(orderId, tenantId);
    this.ensureOrderStatus(order, OrderStatus.PREPARING);

    return this.transitionOrder(
      orderId,
      OrderStatus.PREPARING,
      OrderStatus.READY,
      userId,
      'Order is ready',
    );
  }

  async completeOrder(orderId: string, tenantId: string, userId?: string) {
    const order = await this.findOrder(orderId, tenantId);
    this.ensureOrderStatus(order, OrderStatus.READY);

    return this.transitionOrder(
      orderId,
      OrderStatus.READY,
      OrderStatus.COMPLETED,
      userId,
      'Order completed',
    );
  }

  async markPaid(orderId: string, tenantId: string, userId?: string) {
    const order = await this.findOrder(orderId, tenantId);
    this.ensureOrderStatus(order, OrderStatus.COMPLETED);

    return this.transitionOrder(
      orderId,
      OrderStatus.COMPLETED,
      OrderStatus.PAID,
      userId,
      'Order paid',
    );
  }

  async getOrderHistory(orderId: string, tenantId: string) {
    const order = await this.findOrder(orderId, tenantId);

    return this.prisma.orderStatusHistory.findMany({
      where: { orderId: order.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getOrderAvailableTransitions(orderId: string, tenantId: string) {
    const order = await this.findOrder(orderId, tenantId);
    return {
      currentStatus: order.status,
      availableTransitions: this.getAvailableTransitions(order.status),
    };
  }

  private async findOrder(orderId: string, tenantId: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        tenantId,
      },
    });

    if (!order) {
      throw new AppNotFoundException(MESSAGE_KEYS.ORDER_NOT_FOUND, {
        orderId,
      });
    }

    return order;
  }

  private async transitionOrder(
    orderId: string,
    fromStatus: OrderStatus,
    toStatus: OrderStatus,
    userId?: string,
    note?: string,
  ) {
    const timestampUpdates = this.getTimestampUpdates(toStatus);

    const updatedOrder = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.update({
        where: { id: orderId },
        data: {
          status: toStatus,
          ...timestampUpdates,
        },
        include: {
          items: {
            include: {
              menuItem: true,
            },
          },
          table: true,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          fromStatus,
          toStatus,
          changedBy: userId,
          note,
        },
      });

      return order;
    });

    // Emit real-time event after transaction commits
    this.eventsService.emitOrderStatusChanged(updatedOrder, fromStatus);

    return updatedOrder;
  }

  private getTimestampUpdates(status: OrderStatus): Record<string, Date> {
    const now = new Date();

    switch (status) {
      case OrderStatus.CONFIRMED:
        return { confirmedAt: now };
      case OrderStatus.COMPLETED:
        return { completedAt: now };
      case OrderStatus.PAID:
        return { paidAt: now };
      case OrderStatus.CANCELLED:
        return { cancelledAt: now };
      default:
        return {};
    }
  }
}
