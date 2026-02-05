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

import {
  AddOrderItemDto,
  CreateOrderDto,
  ModifyOrderDto,
  OrderPaginationQueryDto,
  SearchOrdersDto,
  UpdateOrderDto,
  UpdateOrderItemDto,
} from './dto';

const DEFAULT_ORDER_INCLUDE = {
  items: {
    include: {
      menuItem: true,
    },
  },
  table: true,
};

function menuItemDisplayName(name: unknown, locale: string): string {
  const n = name as Record<string, string> | null;
  if (!n) return '';
  return n[locale] ?? n['vi'] ?? n['en'] ?? Object.values(n)[0] ?? '';
}

@Injectable()
export class OrderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
  ) {}

  private async generateOrderNumber(
    tenantId: string,
    tx: Prisma.TransactionClient,
  ): Promise<string> {
    const today = new Date();
    const { startOfDay, endOfDay } = this.getDayBounds(today);
    const dateStr = this.formatDate(today);

    const count = await tx.order.count({
      where: {
        tenantId,
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    const sequence = String(count + 1).padStart(4, '0');
    return `ORD-${dateStr}-${sequence}`;
  }

  private formatDate(date: Date): string {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    return `${year}${month}${day}`;
  }

  private getDayBounds(date: Date) {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const day = date.getUTCDate();

    return {
      startOfDay: new Date(Date.UTC(year, month, day, 0, 0, 0, 0)),
      endOfDay: new Date(Date.UTC(year, month, day, 23, 59, 59, 999)),
    };
  }

  private convertPriceToNumber(price: Prisma.Decimal | number): number {
    return typeof price === 'number' ? price : Number(price);
  }

  private calculateTotals(
    items: Array<{ quantity: number; unitPrice: Prisma.Decimal | number }>,
    taxRate: number = 0,
  ): { subtotal: Prisma.Decimal; tax: Prisma.Decimal; total: Prisma.Decimal } {
    const subtotal = items.reduce((sum, item) => {
      const price = this.convertPriceToNumber(item.unitPrice);
      return sum + price * item.quantity;
    }, 0);

    const tax = subtotal * taxRate;
    const total = subtotal + tax;

    return {
      subtotal: new Prisma.Decimal(subtotal),
      tax: new Prisma.Decimal(tax),
      total: new Prisma.Decimal(total),
    };
  }

  private async validateTable(tableId: string, tenantId: string) {
    const table = await this.prisma.table.findFirst({
      where: {
        id: tableId,
        tenantId,
        deletedAt: null,
        isActive: true,
      },
    });

    if (!table) {
      throw new AppNotFoundException(MESSAGE_KEYS.ORDER_TABLE_NOT_FOUND, {
        tableId,
      });
    }
  }

  private async validateAndGetMenuItems(
    itemDtos: CreateOrderDto['items'],
    tenantId: string,
  ): Promise<
    Map<
      string,
      {
        id: string;
        name: unknown;
        price: Prisma.Decimal;
        imageUrl: string | null;
        isAvailable: boolean;
      }
    >
  > {
    const menuItemIds = itemDtos.map((item) => item.menuItemId);
    const uniqueMenuItemIds = [...new Set(menuItemIds)];

    const menuItems = await this.prisma.menuItem.findMany({
      where: {
        id: { in: uniqueMenuItemIds },
        tenantId,
        deletedAt: null,
      },
    });

    if (menuItems.length !== uniqueMenuItemIds.length) {
      const foundIds = menuItems.map((m) => m.id);
      const notFoundIds = uniqueMenuItemIds.filter(
        (id) => !foundIds.includes(id),
      );
      throw new AppNotFoundException(MESSAGE_KEYS.ORDER_ITEMS_NOT_FOUND, {
        menuItemIds: notFoundIds,
      });
    }

    const unavailableItems = menuItems.filter((m) => !m.isAvailable);
    if (unavailableItems.length > 0) {
      throw new AppBadRequestException(MESSAGE_KEYS.MENU_ITEM_NOT_AVAILABLE, {
        menuItemNames: unavailableItems.map((m) =>
          menuItemDisplayName(m.name, 'vi'),
        ),
      });
    }

    return new Map(menuItems.map((m) => [m.id, m]));
  }

  private buildOrderItemsData(
    itemDtos: CreateOrderDto['items'],
    menuItemMap: Map<
      string,
      {
        id: string;
        name: unknown;
        price: Prisma.Decimal;
        imageUrl: string | null;
        isAvailable: boolean;
      }
    >,
    locale: string,
  ) {
    return itemDtos.map((item) => {
      const menuItem = menuItemMap.get(item.menuItemId);
      if (!menuItem) {
        throw new Error(`Menu item not found: ${item.menuItemId}`);
      }
      const unitPrice = Number(menuItem.price);
      const totalPrice = unitPrice * item.quantity;

      return {
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        unitPrice: new Prisma.Decimal(unitPrice),
        totalPrice: new Prisma.Decimal(totalPrice),
        note: item.note,
        menuItemName: menuItemDisplayName(menuItem.name, locale),
        menuItemImage: menuItem.imageUrl,
        status: OrderItemStatus.PENDING,
      };
    });
  }

  async create(dto: CreateOrderDto) {
    if (!dto.tenantId) {
      throw new AppBadRequestException(MESSAGE_KEYS.TENANT_REQUIRED);
    }

    if (dto.tableId) {
      await this.validateTable(dto.tableId, dto.tenantId);
    }

    const menuItemMap = await this.validateAndGetMenuItems(
      dto.items,
      dto.tenantId,
    );
    const locale = dto.locale ?? 'vi';
    const orderItemsData = this.buildOrderItemsData(
      dto.items,
      menuItemMap,
      locale,
    );
    const totals = this.calculateTotals(orderItemsData);

    const newOrder = await this.prisma.$transaction(async (tx) => {
      const orderNumber = await this.generateOrderNumber(dto.tenantId, tx);

      const createdOrder = await tx.order.create({
        data: {
          tenantId: dto.tenantId,
          tableId: dto.tableId,
          orderNumber,
          customerName: dto.customerName,
          note: dto.note,
          status: OrderStatus.PENDING,
          subtotal: totals.subtotal,
          tax: totals.tax,
          total: totals.total,
          scheduledFor: dto.scheduledFor
            ? new Date(dto.scheduledFor)
            : undefined,
          items: {
            create: orderItemsData,
          },
        },
        include: DEFAULT_ORDER_INCLUDE,
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: createdOrder.id,
          fromStatus: null,
          toStatus: OrderStatus.PENDING,
          note: 'Order created',
        },
      });

      return createdOrder;
    });
    this.eventsService.emitOrderCreated(newOrder);

    return newOrder;
  }

  private buildWhereClause(
    tenantId: string,
    query?: OrderPaginationQueryDto,
  ): Prisma.OrderWhereInput {
    const search = query?.search?.trim();

    return {
      tenantId,
      ...(search && {
        OR: [
          { orderNumber: { contains: search, mode: 'insensitive' } },
          { customerName: { contains: search, mode: 'insensitive' } },
        ],
      }),
      ...(query?.status && { status: query.status }),
      ...(query?.tableId && { tableId: query.tableId }),
      ...(query?.startDate && {
        createdAt: {
          gte: new Date(query.startDate),
        },
      }),
      ...(query?.endDate && {
        createdAt: {
          ...(query?.startDate && { gte: new Date(query.startDate) }),
          lte: new Date(query.endDate),
        },
      }),
    };
  }

  async findAll(
    tenantId: string,
    query?: OrderPaginationQueryDto,
  ): Promise<PaginatedResult<unknown>> {
    const page = query?.page ?? 1;
    const limit = query?.limit ?? 10;
    const skip = (page - 1) * limit;

    const whereClause = this.buildWhereClause(tenantId, query);

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where: whereClause,
        include: {
          ...DEFAULT_ORDER_INCLUDE,
          _count: {
            select: { items: true },
          },
        },
        orderBy: { createdAt: 'desc' },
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

  async findHistory(
    tenantId: string,
    query?: OrderPaginationQueryDto,
  ): Promise<PaginatedResult<unknown>> {
    const page = query?.page ?? 1;
    const limit = query?.limit ?? 10;
    const skip = (page - 1) * limit;

    const whereClause = this.buildWhereClause(tenantId, query);
    const historyWhere: Prisma.OrderWhereInput = {
      ...whereClause,
      status: {
        in: [OrderStatus.COMPLETED, OrderStatus.PAID, OrderStatus.CANCELLED],
      },
    };

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where: historyWhere,
        include: {
          ...DEFAULT_ORDER_INCLUDE,
          _count: { select: { items: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.order.count({ where: historyWhere }),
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

  async findOne(id: string, tenantId: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        id,
        tenantId,
      },
      include: {
        ...DEFAULT_ORDER_INCLUDE,
        statusHistory: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!order) {
      throw new AppNotFoundException(MESSAGE_KEYS.ORDER_NOT_FOUND, { id });
    }

    return order;
  }

  private ensureOrderPending(status: OrderStatus) {
    if (status !== OrderStatus.PENDING) {
      throw new AppBadRequestException(MESSAGE_KEYS.ORDER_CANNOT_MODIFY);
    }
  }

  async update(id: string, tenantId: string, dto: UpdateOrderDto) {
    const order = await this.findOne(id, tenantId);
    this.ensureOrderPending(order.status);

    if (dto.tableId) {
      await this.validateTable(dto.tableId, tenantId);
    }

    return this.prisma.order.update({
      where: { id },
      data: dto,
      include: DEFAULT_ORDER_INCLUDE,
    });
  }

  private async updateOrderTotals(
    tx: Prisma.TransactionClient,
    orderId: string,
  ) {
    const allItems = await tx.orderItem.findMany({
      where: { orderId },
    });
    return this.calculateTotals(allItems);
  }

  async addItem(orderId: string, tenantId: string, dto: AddOrderItemDto) {
    const order = await this.findOne(orderId, tenantId);
    this.ensureOrderPending(order.status);

    const menuItem = await this.prisma.menuItem.findFirst({
      where: {
        id: dto.menuItemId,
        tenantId,
        deletedAt: null,
      },
    });

    if (!menuItem) {
      throw new AppNotFoundException(MESSAGE_KEYS.MENU_ITEM_NOT_FOUND, {
        menuItemId: dto.menuItemId,
      });
    }

    if (!menuItem.isAvailable) {
      throw new AppBadRequestException(MESSAGE_KEYS.MENU_ITEM_NOT_AVAILABLE, {
        menuItemName: menuItemDisplayName(menuItem.name, dto.locale ?? 'vi'),
      });
    }

    const unitPrice = Number(menuItem.price);
    const totalPrice = unitPrice * dto.quantity;
    const locale = dto.locale ?? 'vi';

    return this.prisma.$transaction(async (tx) => {
      await tx.orderItem.create({
        data: {
          orderId,
          menuItemId: dto.menuItemId,
          quantity: dto.quantity,
          unitPrice: new Prisma.Decimal(unitPrice),
          totalPrice: new Prisma.Decimal(totalPrice),
          note: dto.note,
          menuItemName: menuItemDisplayName(menuItem.name, locale),
          menuItemImage: menuItem.imageUrl,
          status: OrderItemStatus.PENDING,
        },
      });

      const totals = await this.updateOrderTotals(tx, orderId);

      return tx.order.update({
        where: { id: orderId },
        data: {
          subtotal: totals.subtotal,
          tax: totals.tax,
          total: totals.total,
        },
        include: DEFAULT_ORDER_INCLUDE,
      });
    });
  }

  async updateItem(
    orderId: string,
    itemId: string,
    tenantId: string,
    dto: UpdateOrderItemDto,
  ) {
    const order = await this.findOne(orderId, tenantId);
    this.ensureOrderPending(order.status);

    const item = order.items.find((i) => i.id === itemId);
    if (!item) {
      throw new AppNotFoundException(MESSAGE_KEYS.ORDER_ITEM_NOT_FOUND, {
        itemId,
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const newQuantity = dto.quantity ?? item.quantity;
      const totalPrice = Number(item.unitPrice) * newQuantity;

      await tx.orderItem.update({
        where: { id: itemId },
        data: {
          quantity: newQuantity,
          totalPrice: new Prisma.Decimal(totalPrice),
          note: dto.note ?? item.note,
        },
      });

      const totals = await this.updateOrderTotals(tx, orderId);

      return tx.order.update({
        where: { id: orderId },
        data: {
          subtotal: totals.subtotal,
          tax: totals.tax,
          total: totals.total,
        },
        include: DEFAULT_ORDER_INCLUDE,
      });
    });
  }

  async removeItem(orderId: string, itemId: string, tenantId: string) {
    const order = await this.findOne(orderId, tenantId);
    this.ensureOrderPending(order.status);

    const item = order.items.find((i) => i.id === itemId);
    if (!item) {
      throw new AppNotFoundException(MESSAGE_KEYS.ORDER_ITEM_NOT_FOUND, {
        itemId,
      });
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.orderItem.delete({
        where: { id: itemId },
      });

      const allItems = await tx.orderItem.findMany({
        where: { orderId },
      });

      if (allItems.length === 0) {
        throw new AppBadRequestException(MESSAGE_KEYS.ORDER_EMPTY_ITEMS);
      }

      const totals = this.calculateTotals(allItems);

      return tx.order.update({
        where: { id: orderId },
        data: {
          subtotal: totals.subtotal,
          tax: totals.tax,
          total: totals.total,
        },
        include: DEFAULT_ORDER_INCLUDE,
      });
    });
  }

  async getStatistics(tenantId: string) {
    const { startOfDay, endOfDay } = this.getDayBounds(new Date());

    const [
      totalOrders,
      pendingOrders,
      confirmedOrders,
      preparingOrders,
      readyOrders,
      completedOrders,
      todayOrders,
      todayRevenue,
    ] = await Promise.all([
      this.prisma.order.count({ where: { tenantId } }),
      this.prisma.order.count({
        where: { tenantId, status: OrderStatus.PENDING },
      }),
      this.prisma.order.count({
        where: { tenantId, status: OrderStatus.CONFIRMED },
      }),
      this.prisma.order.count({
        where: { tenantId, status: OrderStatus.PREPARING },
      }),
      this.prisma.order.count({
        where: { tenantId, status: OrderStatus.READY },
      }),
      this.prisma.order.count({
        where: { tenantId, status: OrderStatus.COMPLETED },
      }),
      this.prisma.order.count({
        where: {
          tenantId,
          createdAt: { gte: startOfDay, lte: endOfDay },
        },
      }),
      this.prisma.order.aggregate({
        where: {
          tenantId,
          status: { in: [OrderStatus.COMPLETED, OrderStatus.PAID] },
          createdAt: { gte: startOfDay, lte: endOfDay },
        },
        _sum: { total: true },
      }),
    ]);

    return {
      totalOrders,
      pendingOrders,
      confirmedOrders,
      preparingOrders,
      readyOrders,
      completedOrders,
      todayOrders,
      todayRevenue: todayRevenue._sum.total || 0,
    };
  }

  async searchOrders(
    tenantId: string,
    searchDto: SearchOrdersDto,
  ): Promise<unknown[]> {
    const where: Prisma.OrderWhereInput = {
      tenantId,
    };

    // Search by order number or customer name
    if (searchDto.search) {
      where.OR = [
        { orderNumber: { contains: searchDto.search, mode: 'insensitive' } },
        { customerName: { contains: searchDto.search, mode: 'insensitive' } },
      ];
    }

    // Filter by status
    if (searchDto.status) {
      where.status = searchDto.status;
    }

    // Filter by table
    if (searchDto.tableId) {
      where.tableId = searchDto.tableId;
    }

    // Filter by creation date range
    if (searchDto.startDate || searchDto.endDate) {
      where.createdAt = {};
      if (searchDto.startDate) {
        where.createdAt.gte = new Date(searchDto.startDate);
      }
      if (searchDto.endDate) {
        where.createdAt.lte = new Date(searchDto.endDate);
      }
    }

    // Filter by scheduled date range
    if (searchDto.scheduledStartDate || searchDto.scheduledEndDate) {
      where.scheduledFor = {};
      if (searchDto.scheduledStartDate) {
        where.scheduledFor.gte = new Date(searchDto.scheduledStartDate);
      }
      if (searchDto.scheduledEndDate) {
        where.scheduledFor.lte = new Date(searchDto.scheduledEndDate);
      }
    }

    // Build orderBy
    const orderBy: Prisma.OrderOrderByWithRelationInput = {};
    const sortBy = searchDto.sortBy || 'createdAt';
    const sortOrder = searchDto.sortOrder || 'desc';

    if (sortBy === 'createdAt') {
      orderBy.createdAt = sortOrder;
    } else if (sortBy === 'total') {
      orderBy.total = sortOrder;
    } else if (sortBy === 'scheduledFor') {
      orderBy.scheduledFor = sortOrder;
    }

    return this.prisma.order.findMany({
      where,
      include: DEFAULT_ORDER_INCLUDE,
      orderBy,
      take: 100, // Limit to 100 results
    });
  }

  async modifyOrder(
    tenantId: string,
    orderId: string,
    modifyDto: ModifyOrderDto,
  ) {
    const order = await this.findOne(tenantId, orderId);

    // Only allow modification for PENDING or CONFIRMED orders
    if (
      order.status !== OrderStatus.PENDING &&
      order.status !== OrderStatus.CONFIRMED
    ) {
      throw new AppBadRequestException(
        MESSAGE_KEYS.ORDER_CANNOT_BE_MODIFIED_STATUS,
        {
          status: order.status,
        },
      );
    }

    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        customerName: modifyDto.customerName,
        note: modifyDto.note,
      },
      include: DEFAULT_ORDER_INCLUDE,
    });

    this.eventsService.emitOrderUpdated(updatedOrder);

    return updatedOrder;
  }
}
