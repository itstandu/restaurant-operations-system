import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { OrderStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma';

import { CancelOrderDto } from './dto';

/**
 * Order State Machine - Manages order state transitions
 *
 * State Flow:
 * PENDING → CONFIRMED → PREPARING → READY → COMPLETED → PAID
 * PENDING/CONFIRMED → CANCELLED
 */
@Injectable()
export class OrderStateMachineService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Valid state transitions map
   */
  private readonly validTransitions: Record<OrderStatus, OrderStatus[]> = {
    [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
    [OrderStatus.CONFIRMED]: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
    [OrderStatus.PREPARING]: [OrderStatus.READY],
    [OrderStatus.READY]: [OrderStatus.COMPLETED],
    [OrderStatus.COMPLETED]: [OrderStatus.PAID],
    [OrderStatus.PAID]: [],
    [OrderStatus.CANCELLED]: [],
  };

  /**
   * Check if a transition is valid
   */
  isValidTransition(from: OrderStatus, to: OrderStatus): boolean {
    return this.validTransitions[from]?.includes(to) ?? false;
  }

  /**
   * Get available transitions for current status
   */
  getAvailableTransitions(currentStatus: OrderStatus): OrderStatus[] {
    return this.validTransitions[currentStatus] ?? [];
  }

  /**
   * Confirm an order (PENDING → CONFIRMED)
   */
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

  /**
   * Cancel an order (PENDING/CONFIRMED → CANCELLED)
   */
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

  /**
   * Mark order as preparing (CONFIRMED → PREPARING)
   * Usually triggered automatically when first item starts preparing
   */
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

  /**
   * Mark order as ready (PREPARING → READY)
   * Usually triggered automatically when all items are ready
   */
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

  /**
   * Complete an order (READY → COMPLETED)
   */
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

  /**
   * Mark order as paid (COMPLETED → PAID)
   */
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

  /**
   * Get order status history
   */
  async getOrderHistory(orderId: string, tenantId: string) {
    const order = await this.findOrder(orderId, tenantId);

    return this.prisma.orderStatusHistory.findMany({
      where: { orderId: order.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get available transitions for an order
   */
  async getOrderAvailableTransitions(orderId: string, tenantId: string) {
    const order = await this.findOrder(orderId, tenantId);
    return {
      currentStatus: order.status,
      availableTransitions: this.getAvailableTransitions(order.status),
    };
  }

  /**
   * Find order and verify tenant
   */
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

  /**
   * Execute state transition
   */
  private async transitionOrder(
    orderId: string,
    fromStatus: OrderStatus,
    toStatus: OrderStatus,
    userId?: string,
    note?: string,
  ) {
    // Get timestamp fields to update based on status
    const timestampUpdates = this.getTimestampUpdates(toStatus);

    return this.prisma.$transaction(async (tx) => {
      // Update order status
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

      // Record status history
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

  /**
   * Get timestamp field updates based on new status
   */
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
