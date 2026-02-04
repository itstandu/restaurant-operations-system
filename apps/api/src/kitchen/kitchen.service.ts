import { Injectable } from '@nestjs/common';

import { MESSAGE_KEYS } from '../common/constants/message-keys';
import {
  AppBadRequestException,
  AppNotFoundException,
} from '../common/exceptions/app.exception';
import { PaginatedResult } from '../common/types/pagination.types';
import { EventsService } from '../events';
import {
  OrderItemStatus,
  OrderStatus,
  Prisma,
} from '../generated/prisma/client';
import { PrismaService } from '../prisma';

import { KitchenOrdersQueryDto, UpdateItemStatusDto } from './dto';

@Injectable()
export class KitchenService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
  ) {}

  private readonly validItemTransitions: Record<
    OrderItemStatus,
    OrderItemStatus[]
  > = {
    [OrderItemStatus.PENDING]: [OrderItemStatus.PREPARING],
    [OrderItemStatus.PREPARING]: [OrderItemStatus.READY],
    [OrderItemStatus.READY]: [OrderItemStatus.SERVED],
    [OrderItemStatus.SERVED]: [],
  };

  private readonly ACTIVE_ORDER_STATUSES: OrderStatus[] = [
    OrderStatus.CONFIRMED,
    OrderStatus.PREPARING,
    OrderStatus.READY,
  ];

  async getKitchenOrders(
    tenantId: string,
    query?: KitchenOrdersQueryDto,
  ): Promise<PaginatedResult<unknown>> {
    const page = query?.page ?? 1;
    const limit = query?.limit ?? 50;
    const skip = (page - 1) * limit;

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
        orderBy: { createdAt: 'asc' },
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
      throw new AppNotFoundException(MESSAGE_KEYS.KITCHEN_ORDER_NOT_FOUND, {
        orderId,
      });
    }

    return order;
  }

  private isOrderActiveForKitchen(status: OrderStatus): boolean {
    return this.ACTIVE_ORDER_STATUSES.includes(status);
  }

  private async getOrderWithItems(orderId: string, tenantId: string) {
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
      throw new AppNotFoundException(MESSAGE_KEYS.KITCHEN_ORDER_NOT_FOUND);
    }

    if (!this.isOrderActiveForKitchen(order.status)) {
      throw new AppBadRequestException(MESSAGE_KEYS.KITCHEN_INVALID_STATUS, {
        status: order.status,
      });
    }

    return order;
  }

  private isItemStatusValid(
    currentStatus: OrderItemStatus,
    targetStatus: OrderItemStatus,
  ): boolean {
    const validNextStatuses = this.validItemTransitions[currentStatus];
    return validNextStatuses.includes(targetStatus);
  }

  private validateItemTransition(
    item: { id: string; status: OrderItemStatus; menuItemName: string },
    targetStatus: OrderItemStatus,
  ) {
    if (!this.isItemStatusValid(item.status, targetStatus)) {
      throw new AppBadRequestException(
        MESSAGE_KEYS.ORDER_ITEM_INVALID_STATUS_TRANSITION,
        {
          menuItemName: item.menuItemName,
          currentStatus: item.status,
          targetStatus,
        },
      );
    }
  }

  async updateItemStatus(
    orderId: string,
    itemId: string,
    tenantId: string,
    dto: UpdateItemStatusDto,
    userId?: string,
  ) {
    const order = await this.getOrderWithItems(orderId, tenantId);

    const item = order.items.find((i) => i.id === itemId);
    if (!item) {
      throw new AppNotFoundException(MESSAGE_KEYS.KITCHEN_ITEM_NOT_FOUND, {
        itemId,
      });
    }

    const previousStatus = item.status;
    this.validateItemTransition(item, dto.status);

    const timestampUpdate = this.getItemTimestampUpdate(dto.status);

    const updatedOrder = await this.prisma.$transaction(async (tx) => {
      await tx.orderItem.update({
        where: { id: itemId },
        data: {
          status: dto.status,
          ...timestampUpdate,
        },
      });

      await this.checkAndUpdateOrderStatus(tx, orderId, userId);

      return tx.order.findFirst({
        where: { id: orderId },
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
    });

    // Emit real-time event after transaction commits
    if (updatedOrder) {
      this.eventsService.emitKitchenItemStatusChanged(
        updatedOrder,
        { id: itemId, menuItemName: item.menuItemName, status: dto.status },
        previousStatus,
      );
    }

    return updatedOrder;
  }

  async batchUpdateItemStatus(
    orderId: string,
    itemIds: string[],
    tenantId: string,
    status: OrderItemStatus,
    userId?: string,
  ) {
    const order = await this.getOrderWithItems(orderId, tenantId);

    const foundItems = order.items.filter((i) => itemIds.includes(i.id));
    if (foundItems.length !== itemIds.length) {
      throw new AppBadRequestException(MESSAGE_KEYS.KITCHEN_ITEM_NOT_FOUND);
    }

    for (const item of foundItems) {
      this.validateItemTransition(item, status);
    }

    const timestampUpdate = this.getItemTimestampUpdate(status);

    return this.prisma.$transaction(async (tx) => {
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

      await this.checkAndUpdateOrderStatus(tx, orderId, userId);

      return tx.order.findFirst({
        where: { id: orderId },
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
    });
  }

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

  private shouldAutoTransitionToPreparing(
    currentStatus: OrderStatus,
    anyItemPreparing: boolean,
  ): boolean {
    return currentStatus === OrderStatus.CONFIRMED && anyItemPreparing;
  }

  private shouldAutoTransitionToReady(
    currentStatus: OrderStatus,
    allItemsReady: boolean,
  ): boolean {
    return currentStatus === OrderStatus.PREPARING && allItemsReady;
  }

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

    if (this.shouldAutoTransitionToPreparing(order.status, anyItemPreparing)) {
      newStatus = OrderStatus.PREPARING;
      note = 'Auto-transitioned: Item preparation started';
    } else if (this.shouldAutoTransitionToReady(order.status, allItemsReady)) {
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
