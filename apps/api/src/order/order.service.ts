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

import {
  AddOrderItemDto,
  CreateOrderDto,
  OrderPaginationQueryDto,
  UpdateOrderDto,
  UpdateOrderItemDto,
} from './dto';

@Injectable()
export class OrderService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generate next order number for a tenant (must be called inside transaction)
   */
  private async generateOrderNumber(
    tenantId: string,
    tx: Prisma.TransactionClient,
  ): Promise<string> {
    const today = new Date();
    // Use UTC for both date string and range queries to ensure consistency
    const year = today.getUTCFullYear();
    const month = String(today.getUTCMonth() + 1).padStart(2, '0');
    const day = String(today.getUTCDate()).padStart(2, '0');
    const dateStr = `${year}${month}${day}`;

    // Create start and end of day boundaries in UTC
    const startOfDay = new Date(
      Date.UTC(year, today.getUTCMonth(), today.getUTCDate(), 0, 0, 0, 0),
    );
    const endOfDay = new Date(
      Date.UTC(year, today.getUTCMonth(), today.getUTCDate(), 23, 59, 59, 999),
    );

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

  /**
   * Calculate order totals
   */
  private calculateTotals(
    items: Array<{ quantity: number; unitPrice: Prisma.Decimal | number }>,
    taxRate: number = 0,
  ): { subtotal: Prisma.Decimal; tax: Prisma.Decimal; total: Prisma.Decimal } {
    const subtotal = items.reduce((sum, item) => {
      const price =
        typeof item.unitPrice === 'number'
          ? item.unitPrice
          : Number(item.unitPrice);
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

  /**
   * Create a new order
   */
  async create(dto: CreateOrderDto) {
    if (!dto.tenantId) {
      throw new BadRequestException('Tenant ID is required');
    }

    // Verify table exists if provided
    if (dto.tableId) {
      const table = await this.prisma.table.findFirst({
        where: {
          id: dto.tableId,
          tenantId: dto.tenantId,
          deletedAt: null,
          isActive: true,
        },
      });

      if (!table) {
        throw new NotFoundException(`Table with id '${dto.tableId}' not found`);
      }
    }

    // Fetch all menu items and validate
    const menuItemIds = dto.items.map((item) => item.menuItemId);
    const uniqueMenuItemIds = Array.from(new Set(menuItemIds));
    const menuItems = await this.prisma.menuItem.findMany({
      where: {
        id: { in: uniqueMenuItemIds },
        tenantId: dto.tenantId,
        deletedAt: null,
      },
    });

    if (menuItems.length !== uniqueMenuItemIds.length) {
      const foundIds = menuItems.map((m) => m.id);
      const notFoundIds = uniqueMenuItemIds.filter(
        (id) => !foundIds.includes(id),
      );
      throw new NotFoundException(
        `Menu items not found: ${notFoundIds.join(', ')}`,
      );
    }

    // Check if all items are available
    const unavailableItems = menuItems.filter((m) => !m.isAvailable);
    if (unavailableItems.length > 0) {
      throw new BadRequestException(
        `Menu items not available: ${unavailableItems.map((m) => m.name).join(', ')}`,
      );
    }

    // Create a map of menu items for easy lookup
    const menuItemMap = new Map(menuItems.map((m) => [m.id, m]));

    // Prepare order items with prices
    const orderItemsData = dto.items.map((item) => {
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
        menuItemName: menuItem.name,
        menuItemImage: menuItem.imageUrl,
        status: OrderItemStatus.PENDING,
      };
    });

    // Calculate totals
    const totals = this.calculateTotals(orderItemsData);

    const order = await this.prisma.$transaction(async (tx) => {
      const tenantId = dto.tenantId;
      if (!tenantId) {
        throw new Error('Tenant ID is required');
      }

      const orderNumber = await this.generateOrderNumber(tenantId, tx);

      const newOrder = await tx.order.create({
        data: {
          tenantId,
          tableId: dto.tableId,
          orderNumber,
          customerName: dto.customerName,
          note: dto.note,
          status: OrderStatus.PENDING,
          subtotal: totals.subtotal,
          tax: totals.tax,
          total: totals.total,
          items: {
            create: orderItemsData,
          },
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

      // Create initial status history
      await tx.orderStatusHistory.create({
        data: {
          orderId: newOrder.id,
          fromStatus: null,
          toStatus: OrderStatus.PENDING,
          note: 'Order created',
        },
      });

      return newOrder;
    });

    return order;
  }

  /**
   * Find all orders with pagination and filtering
   */
  async findAll(
    tenantId: string,
    query?: OrderPaginationQueryDto,
  ): Promise<PaginatedResult<unknown>> {
    const page = query?.page ?? 1;
    const limit = query?.limit ?? 10;
    const skip = (page - 1) * limit;
    const search = query?.search?.trim();

    const whereClause: Prisma.OrderWhereInput = {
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

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where: whereClause,
        include: {
          items: {
            include: {
              menuItem: true,
            },
          },
          table: true,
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

  /**
   * Find one order by ID
   */
  async findOne(id: string, tenantId: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        id,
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
        statusHistory: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!order) {
      throw new NotFoundException(`Order with id '${id}' not found`);
    }

    return order;
  }

  /**
   * Update order (only when PENDING)
   */
  async update(id: string, tenantId: string, dto: UpdateOrderDto) {
    const order = await this.findOne(id, tenantId);

    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException(
        'Order can only be updated when in PENDING status',
      );
    }

    // Verify table exists if being updated
    if (dto.tableId) {
      const table = await this.prisma.table.findFirst({
        where: {
          id: dto.tableId,
          tenantId,
          deletedAt: null,
          isActive: true,
        },
      });

      if (!table) {
        throw new NotFoundException(`Table with id '${dto.tableId}' not found`);
      }
    }

    return this.prisma.order.update({
      where: { id },
      data: dto,
      include: {
        items: {
          include: {
            menuItem: true,
          },
        },
        table: true,
      },
    });
  }

  /**
   * Add item to order (only when PENDING)
   */
  async addItem(orderId: string, tenantId: string, dto: AddOrderItemDto) {
    const order = await this.findOne(orderId, tenantId);

    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException(
        'Items can only be added when order is in PENDING status',
      );
    }

    // Verify menu item
    const menuItem = await this.prisma.menuItem.findFirst({
      where: {
        id: dto.menuItemId,
        tenantId,
        deletedAt: null,
      },
    });

    if (!menuItem) {
      throw new NotFoundException(
        `Menu item with id '${dto.menuItemId}' not found`,
      );
    }

    if (!menuItem.isAvailable) {
      throw new BadRequestException(
        `Menu item '${menuItem.name}' is not available`,
      );
    }

    const unitPrice = Number(menuItem.price);
    const totalPrice = unitPrice * dto.quantity;

    // Add item and recalculate totals
    const updatedOrder = await this.prisma.$transaction(async (tx) => {
      await tx.orderItem.create({
        data: {
          orderId,
          menuItemId: dto.menuItemId,
          quantity: dto.quantity,
          unitPrice: new Prisma.Decimal(unitPrice),
          totalPrice: new Prisma.Decimal(totalPrice),
          note: dto.note,
          menuItemName: menuItem.name,
          menuItemImage: menuItem.imageUrl,
          status: OrderItemStatus.PENDING,
        },
      });

      // Recalculate totals
      const allItems = await tx.orderItem.findMany({
        where: { orderId },
      });

      const totals = this.calculateTotals(allItems);

      return tx.order.update({
        where: { id: orderId },
        data: {
          subtotal: totals.subtotal,
          tax: totals.tax,
          total: totals.total,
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
    });

    return updatedOrder;
  }

  /**
   * Update order item (only when PENDING)
   */
  async updateItem(
    orderId: string,
    itemId: string,
    tenantId: string,
    dto: UpdateOrderItemDto,
  ) {
    const order = await this.findOne(orderId, tenantId);

    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException(
        'Items can only be updated when order is in PENDING status',
      );
    }

    const item = order.items.find((i) => i.id === itemId);
    if (!item) {
      throw new NotFoundException(`Order item with id '${itemId}' not found`);
    }

    // Update item and recalculate totals
    const updatedOrder = await this.prisma.$transaction(async (tx) => {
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

      // Recalculate totals
      const allItems = await tx.orderItem.findMany({
        where: { orderId },
      });

      const totals = this.calculateTotals(allItems);

      return tx.order.update({
        where: { id: orderId },
        data: {
          subtotal: totals.subtotal,
          tax: totals.tax,
          total: totals.total,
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
    });

    return updatedOrder;
  }

  /**
   * Remove item from order (only when PENDING)
   */
  async removeItem(orderId: string, itemId: string, tenantId: string) {
    const order = await this.findOne(orderId, tenantId);

    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException(
        'Items can only be removed when order is in PENDING status',
      );
    }

    const item = order.items.find((i) => i.id === itemId);
    if (!item) {
      throw new NotFoundException(`Order item with id '${itemId}' not found`);
    }

    // Remove item and recalculate totals
    const updatedOrder = await this.prisma.$transaction(async (tx) => {
      // Delete the item first
      await tx.orderItem.delete({
        where: { id: itemId },
      });

      // Fetch remaining items to check count and recalculate totals
      const allItems = await tx.orderItem.findMany({
        where: { orderId },
      });

      // Ensure at least one item remains (check inside transaction to prevent race condition)
      if (allItems.length === 0) {
        throw new BadRequestException(
          'Cannot remove the last item. Delete the order instead.',
        );
      }

      const totals = this.calculateTotals(allItems);

      return tx.order.update({
        where: { id: orderId },
        data: {
          subtotal: totals.subtotal,
          tax: totals.tax,
          total: totals.total,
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
    });

    return updatedOrder;
  }

  /**
   * Get order statistics for a tenant
   */
  async getStatistics(tenantId: string) {
    const today = new Date();
    // Use UTC for consistency with order number generation
    const year = today.getUTCFullYear();
    const month = today.getUTCMonth();
    const day = today.getUTCDate();
    const startOfDay = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
    const endOfDay = new Date(Date.UTC(year, month, day, 23, 59, 59, 999));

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
}
