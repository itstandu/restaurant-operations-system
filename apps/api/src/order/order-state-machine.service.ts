import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { OrderStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma';

import { CancelOrderDto } from './dto';

@Injectable()
export class OrderStateMachineService {
  constructor(private readonly prisma: PrismaService) {}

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

  async confirmOrder(orderId: string, tenantId: string, userId?: string) {
    const order = await this.findOrder(orderId, tenantId);

    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException(
        `Cannot confirm order in ${order.status} status. Order must be PENDING.`,
      );
    }

    return this.transitionOrder(
      orderId,
      OrderStatus.PENDING,
      OrderStatus.CONFIRMED,
      userId,
      'Order confirmed',
    );
  }

  async cancelOrder(
    orderId: string,
    tenantId: string,
    dto?: CancelOrderDto,
    userId?: string,
  ) {
    const order = await this.findOrder(orderId, tenantId);

    if (
      order.status !== OrderStatus.PENDING &&
      order.status !== OrderStatus.CONFIRMED
    ) {
      throw new BadRequestException(
        `Cannot cancel order in ${order.status} status. Order must be PENDING or CONFIRMED.`,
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

    if (order.status !== OrderStatus.CONFIRMED) {
      throw new BadRequestException(
        `Cannot start preparing order in ${order.status} status. Order must be CONFIRMED.`,
      );
    }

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

    if (order.status !== OrderStatus.PREPARING) {
      throw new BadRequestException(
        `Cannot mark order ready in ${order.status} status. Order must be PREPARING.`,
      );
    }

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

    if (order.status !== OrderStatus.READY) {
      throw new BadRequestException(
        `Cannot complete order in ${order.status} status. Order must be READY.`,
      );
    }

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

    if (order.status !== OrderStatus.COMPLETED) {
      throw new BadRequestException(
        `Cannot mark order paid in ${order.status} status. Order must be COMPLETED.`,
      );
    }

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
      throw new NotFoundException(`Order with id '${orderId}' not found`);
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

    return this.prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.order.update({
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

      return updatedOrder;
    });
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
