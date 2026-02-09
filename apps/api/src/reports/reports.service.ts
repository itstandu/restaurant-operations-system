import { Injectable } from '@nestjs/common';

import { OrderStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma';
import { RedisService } from '../redis/redis.service';

import { type ReportQueryDto } from './dto';

@Injectable()
export class ReportsService {
  private readonly cacheTtlSeconds = 60;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  private getDateRange(query: ReportQueryDto) {
    const now = new Date();
    let startDate: Date;
    let endDate = new Date(now);

    if (query.startDate && query.endDate) {
      startDate = new Date(query.startDate);
      endDate = new Date(query.endDate);
    } else if (query.period === 'daily') {
      startDate = new Date(now);
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
    } else if (query.period === 'weekly') {
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 7);
      startDate.setHours(0, 0, 0, 0);
    } else if (query.period === 'monthly') {
      startDate = new Date(now);
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);
    } else {
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 30);
      startDate.setHours(0, 0, 0, 0);
    }

    return { startDate, endDate };
  }

  async getSalesReport(tenantId: string, query: ReportQueryDto) {
    const { startDate, endDate } = this.getDateRange(query);

    const cacheKey = [
      'reports',
      'sales',
      tenantId,
      query.period ?? '',
      startDate.toISOString(),
      endDate.toISOString(),
    ].join(':');

    const cached = await this.redis.get<{
      period: string;
      startDate: string;
      endDate: string;
      totalOrders: number;
      totalRevenue: number;
      totalTax: number;
      totalSubtotal: number;
      averageOrderValue: number;
      paymentMethodBreakdown: Record<string, number>;
    }>(cacheKey);

    if (cached) {
      return {
        ...cached,
        startDate: new Date(cached.startDate),
        endDate: new Date(cached.endDate),
      };
    }

    const orders = await this.prisma.order.findMany({
      where: {
        tenantId,
        status: { in: [OrderStatus.COMPLETED, OrderStatus.PAID] },
        createdAt: { gte: startDate, lte: endDate },
      },
      include: {
        items: true,
        payments: true,
      },
    });

    const totalOrders = orders.length;
    const totalRevenue = orders.reduce(
      (sum, order) => sum + Number(order.total),
      0,
    );
    const totalTax = orders.reduce((sum, order) => sum + Number(order.tax), 0);
    const totalSubtotal = orders.reduce(
      (sum, order) => sum + Number(order.subtotal),
      0,
    );

    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    const paymentMethodBreakdown = orders
      .flatMap((o) => o.payments)
      .reduce(
        (acc, payment) => {
          const method = payment.method;
          acc[method] = (acc[method] || 0) + Number(payment.amount);
          return acc;
        },
        {} as Record<string, number>,
      );

    const result = {
      period: query.period || 'daily',
      startDate,
      endDate,
      totalOrders,
      totalRevenue,
      totalTax,
      totalSubtotal,
      averageOrderValue,
      paymentMethodBreakdown,
    };

    await this.redis.set(
      cacheKey,
      {
        ...result,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
      this.cacheTtlSeconds,
    );

    return result;
  }

  async getOrderAnalytics(tenantId: string, query: ReportQueryDto) {
    const { startDate, endDate } = this.getDateRange(query);

    const ordersByStatus = await this.prisma.order.groupBy({
      by: ['status'],
      where: {
        tenantId,
        createdAt: { gte: startDate, lte: endDate },
      },
      _count: { id: true },
    });

    const statusBreakdown = ordersByStatus.reduce(
      (acc, item) => {
        acc[item.status] = item._count.id;
        return acc;
      },
      {} as Record<string, number>,
    );

    const topItems = await this.prisma.orderItem.groupBy({
      by: ['menuItemId', 'menuItemName'],
      where: {
        order: {
          tenantId,
          createdAt: { gte: startDate, lte: endDate },
          status: { in: [OrderStatus.COMPLETED, OrderStatus.PAID] },
        },
      },
      _sum: {
        quantity: true,
        totalPrice: true,
      },
      orderBy: {
        _sum: {
          quantity: 'desc',
        },
      },
      take: 10,
    });

    const topSellingItems = topItems.map((item) => ({
      menuItemId: item.menuItemId,
      menuItemName: item.menuItemName,
      totalQuantity: item._sum.quantity || 0,
      totalRevenue: Number(item._sum.totalPrice || 0),
    }));

    const hourlyDistribution = await this.prisma.$queryRaw<
      Array<{ hour: number; count: bigint }>
    >`
      SELECT 
        EXTRACT(HOUR FROM "createdAt") as hour,
        COUNT(*) as count
      FROM "orders"
      WHERE "tenantId" = ${tenantId}
        AND "createdAt" >= ${startDate}
        AND "createdAt" <= ${endDate}
      GROUP BY hour
      ORDER BY hour
    `;

    const ordersByHour = hourlyDistribution.map((item) => ({
      hour: Number(item.hour),
      count: Number(item.count),
    }));

    return {
      period: query.period || 'daily',
      startDate,
      endDate,
      statusBreakdown,
      topSellingItems,
      ordersByHour,
    };
  }

  async getDashboardSummary(tenantId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [todayOrders, todayRevenue, activeOrders, totalMenuItems] =
      await Promise.all([
        this.prisma.order.count({
          where: {
            tenantId,
            createdAt: { gte: today, lt: tomorrow },
          },
        }),
        this.prisma.order.aggregate({
          where: {
            tenantId,
            createdAt: { gte: today, lt: tomorrow },
            status: { in: [OrderStatus.COMPLETED, OrderStatus.PAID] },
          },
          _sum: { total: true },
        }),
        this.prisma.order.count({
          where: {
            tenantId,
            status: {
              in: [
                OrderStatus.PENDING,
                OrderStatus.CONFIRMED,
                OrderStatus.PREPARING,
                OrderStatus.READY,
              ],
            },
          },
        }),
        this.prisma.menuItem.count({
          where: {
            tenantId,
            isAvailable: true,
            deletedAt: null,
          },
        }),
      ]);

    return {
      todayOrders,
      todayRevenue: Number(todayRevenue._sum.total || 0),
      activeOrders,
      totalMenuItems,
    };
  }
}
