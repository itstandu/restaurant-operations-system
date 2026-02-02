import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PaginatedResult } from '../common/types/pagination.types';
import {
  OrderItemStatus,
  OrderStatus,
  Prisma,
} from '../generated/prisma/client';
import { PrismaService } from '../prisma';

import { KitchenOrdersQueryDto, UpdateItemStatusDto } from './dto';

@Injectable()
export class KitchenService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Valid item status transitions
   */
  private readonly validItemTransitions: Record<
    OrderItemStatus,
    OrderItemStatus[]
  > = {
    [OrderItemStatus.PENDING]: [OrderItemStatus.PREPARING],
    [OrderItemStatus.PREPARING]: [OrderItemStatus.READY],
    [OrderItemStatus.READY]: [OrderItemStatus.SERVED],
    [OrderItemStatus.SERVED]: [],
  };

  /**
   * Get orders for kitchen display
   * Default: CONFIRMED and PREPARING orders sorted by creation time (FIFO)
   */
  async getKitchenOrders(
    tenantId: string,
    query?: KitchenOrdersQueryDto,
  ): Promise<PaginatedResult<unknown>> {
    const page = query?.page ?? 1;
    const limit = query?.limit ?? 50;
    const skip = (page - 1) * limit;

    // Default statuses for kitchen display
    const statuses = query?.status?.length
      ? query.status
      : [OrderStatus.CONFIRMED, OrderStatus.PREPARING];

    const whereClause: Prisma.OrderWhereInput = {
      tenantId,
      status: { in: statuses },
    };

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where: whereClause,
        include: {
          items: {
            include: {
              menuItem: true,
            },
            orderBy: { createdAt: 'asc' },
          },
          table: true,
        },
        orderBy: { createdAt: 'asc' }, // FIFO
        skip,
        take: limit,
      }),
      this.prisma.order.count({ where: whereClause }),
    ]);

    return {
      data: orders,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get a specific order for kitchen
   */
  async getKitchenOrder(orderId: string, tenantId: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        tenantId,
      },
      include: {
        items: {
          include: {
            menuItem: true,
          },
          orderBy: { createdAt: 'asc' },
        },
        table: true,
      },
    });

    if (!order) {
      throw new NotFoundException(`Order with id '${orderId}' not found`);
    }

    return order;
  }

  private readonly ACTIVE_ORDER_STATUSES: OrderStatus[] = [
    OrderStatus.CONFIRMED,
    OrderStatus.PREPARING,
    OrderStatus.READY,
  ];

  /**
   * Update order item status (for kitchen staff)
   */
  async updateItemStatus(
    orderId: string,
    itemId: string,
    tenantId: string,
    dto: UpdateItemStatusDto,
    userId?: string,
  ) {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        tenantId,
      },
      include: {
        items: true,
      },
    });

    if (!order) {
      throw new NotFoundException(`Order with id '${orderId}' not found`);
    }

    if (!this.ACTIVE_ORDER_STATUSES.includes(order.status)) {
      throw new BadRequestException(
        `Cannot update items on order with status ${order.status}`,
      );
    }

    // Find the item
    const item = order.items.find((i) => i.id === itemId);
    if (!item) {
      throw new NotFoundException(`Order item with id '${itemId}' not found`);
    }

    // Validate transition
    const validNextStatuses = this.validItemTransitions[item.status];
    if (!validNextStatuses.includes(dto.status)) {
      throw new BadRequestException(
        `Cannot transition item from ${item.status} to ${dto.status}. Valid transitions: ${validNextStatuses.join(', ') || 'none'}`,
      );
    }

    // Get timestamp field to update
    const timestampUpdate = this.getItemTimestampUpdate(dto.status);

    // Update item status in transaction
    const result = await this.prisma.$transaction(async (tx) => {
      // Update item status
      await tx.orderItem.update({
        where: { id: itemId },
        data: {
          status: dto.status,
          ...timestampUpdate,
        },
      });

      // Check if we need to update order status
      await this.checkAndUpdateOrderStatus(tx, orderId, userId);

      // Return updated order
      return tx.order.findFirst({
        where: { id: orderId },
        include: {
          items: {
            include: {
              menuItem: true,
            },
          },
          table: true,
        },
      });
    });

    return result;
  }

  /**
   * Batch update item statuses (for marking multiple items at once)
   */
  async batchUpdateItemStatus(
    orderId: string,
    itemIds: string[],
    tenantId: string,
    status: OrderItemStatus,
    userId?: string,
  ) {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        tenantId,
      },
      include: {
        items: true,
      },
    });

    if (!order) {
      throw new NotFoundException(`Order with id '${orderId}' not found`);
    }

    if (!this.ACTIVE_ORDER_STATUSES.includes(order.status)) {
      throw new BadRequestException(
        `Cannot update items on order with status ${order.status}`,
      );
    }

    // Validate all items exist
    const foundItems = order.items.filter((i) => itemIds.includes(i.id));
    if (foundItems.length !== itemIds.length) {
      throw new BadRequestException('Some items not found in order');
    }

    // Validate all transitions
    for (const item of foundItems) {
      const validNextStatuses = this.validItemTransitions[item.status];
      if (!validNextStatuses.includes(status)) {
        throw new BadRequestException(
          `Cannot transition item '${item.menuItemName}' from ${item.status} to ${status}`,
        );
      }
    }

    const timestampUpdate = this.getItemTimestampUpdate(status);

    // Update all items in transaction
    const result = await this.prisma.$transaction(async (tx) => {
      await tx.orderItem.updateMany({
        where: {
          id: { in: itemIds },
          orderId,
        },
        data: {
          status,
          ...timestampUpdate,
        },
      });

      // Check if we need to update order status
      await this.checkAndUpdateOrderStatus(tx, orderId, userId);

      // Return updated order
      return tx.order.findFirst({
        where: { id: orderId },
        include: {
          items: {
            include: {
              menuItem: true,
            },
          },
          table: true,
        },
      });
    });

    return result;
  }

  /**
   * Get kitchen statistics
   */
  async getKitchenStatistics(tenantId: string) {
    const [
      confirmedOrders,
      preparingOrders,
      readyOrders,
      pendingItems,
      preparingItems,
      readyItems,
    ] = await Promise.all([
      this.prisma.order.count({
        where: { tenantId, status: OrderStatus.CONFIRMED },
      }),
      this.prisma.order.count({
        where: { tenantId, status: OrderStatus.PREPARING },
      }),
      this.prisma.order.count({
        where: { tenantId, status: OrderStatus.READY },
      }),
      this.prisma.orderItem.count({
        where: {
          order: {
            tenantId,
            status: { in: this.ACTIVE_ORDER_STATUSES },
          },
          status: OrderItemStatus.PENDING,
        },
      }),
      this.prisma.orderItem.count({
        where: {
          order: {
            tenantId,
            status: { in: this.ACTIVE_ORDER_STATUSES },
          },
          status: OrderItemStatus.PREPARING,
        },
      }),
      this.prisma.orderItem.count({
        where: {
          order: {
            tenantId,
            status: { in: this.ACTIVE_ORDER_STATUSES },
          },
          status: OrderItemStatus.READY,
        },
      }),
    ]);

    return {
      orders: {
        confirmed: confirmedOrders,
        preparing: preparingOrders,
        ready: readyOrders,
        total: confirmedOrders + preparingOrders,
      },
      items: {
        pending: pendingItems,
        preparing: preparingItems,
        ready: readyItems,
      },
    };
  }

  /**
   * Check and auto-update order status based on item statuses
   */
  private async checkAndUpdateOrderStatus(
    tx: Prisma.TransactionClient,
    orderId: string,
    userId?: string,
  ) {
    const order = await tx.order.findFirst({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) return;

    const allItems = order.items;
    const allItemsReady = allItems.every(
      (item) =>
        item.status === OrderItemStatus.READY ||
        item.status === OrderItemStatus.SERVED,
    );
    const anyItemPreparing = allItems.some(
      (item) => item.status === OrderItemStatus.PREPARING,
    );

    let newStatus: OrderStatus | null = null;
    let note = '';

    // Auto-transition: CONFIRMED → PREPARING when first item starts preparing
    if (order.status === OrderStatus.CONFIRMED && anyItemPreparing) {
      newStatus = OrderStatus.PREPARING;
      note = 'Auto-transitioned: Item preparation started';
    }
    // Auto-transition: PREPARING → READY when all items ready
    else if (order.status === OrderStatus.PREPARING && allItemsReady) {
      newStatus = OrderStatus.READY;
      note = 'Auto-transitioned: All items ready';
    }

    if (newStatus) {
      await tx.order.update({
        where: { id: orderId },
        data: { status: newStatus },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          fromStatus: order.status,
          toStatus: newStatus,
          changedBy: userId,
          note,
        },
      });
    }
  }

  /**
   * Get timestamp field update for item status
   */
  private getItemTimestampUpdate(
    status: OrderItemStatus,
  ): Record<string, Date> {
    const now = new Date();
    switch (status) {
      case OrderItemStatus.PREPARING:
        return { preparedAt: now };
      case OrderItemStatus.READY:
        return { readyAt: now };
      case OrderItemStatus.SERVED:
        return { servedAt: now };
      default:
        return {};
    }
  }
}
