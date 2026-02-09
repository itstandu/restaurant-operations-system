import { Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma';
import { RedisService } from '../redis/redis.service';

import { AnalyticsPeriod, type AnalyticsQueryDto } from './dto';

interface DateRange {
  start: Date;
  end: Date;
}

function getDateRange(query: AnalyticsQueryDto): DateRange {
  const end = query.endDate ? new Date(query.endDate) : new Date();
  let start: Date;

  if (query.startDate) {
    start = new Date(query.startDate);
  } else {
    start = new Date(end);
    switch (query.period) {
      case AnalyticsPeriod.DAILY:
        start.setDate(start.getDate() - 1);
        break;
      case AnalyticsPeriod.WEEKLY:
        start.setDate(start.getDate() - 7);
        break;
      case AnalyticsPeriod.MONTHLY:
      default:
        start.setDate(start.getDate() - 30);
        break;
    }
  }

  return { start, end };
}

function getPreviousDateRange(range: DateRange): DateRange {
  const duration = range.end.getTime() - range.start.getTime();
  return {
    start: new Date(range.start.getTime() - duration),
    end: new Date(range.start.getTime()),
  };
}

@Injectable()
export class AnalyticsService {
  private readonly cacheTtlSeconds = 60;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  private buildCacheKey(
    scope: string,
    tenantId: string,
    query: AnalyticsQueryDto,
  ): string {
    const parts = [
      'analytics',
      scope,
      tenantId,
      query.period ?? '',
      query.startDate ?? '',
      query.endDate ?? '',
    ];

    return parts.join(':');
  }

  /**
   * Revenue trend: daily/weekly/monthly revenue over time
   */
  async getRevenueTrend(tenantId: string, query: AnalyticsQueryDto) {
    const cacheKey = this.buildCacheKey('revenue-trend', tenantId, query);
    const cached =
      await this.redis.get<
        Array<{ period: string; revenue: number; orderCount: number }>
      >(cacheKey);

    if (cached) {
      return cached;
    }

    const { start, end } = getDateRange(query);

    const truncFormat = query.period === AnalyticsPeriod.DAILY ? 'hour' : 'day';

    const results: Array<{
      period: Date;
      revenue: number;
      order_count: bigint;
    }> = await this.prisma.$queryRawUnsafe(
      `SELECT
        date_trunc('${truncFormat}', "createdAt") as period,
        COALESCE(SUM(total::numeric), 0) as revenue,
        COUNT(*) as order_count
      FROM orders
      WHERE "tenantId" = $1
        AND status IN ('COMPLETED', 'PAID')
        AND "createdAt" >= $2
        AND "createdAt" <= $3
      GROUP BY period
      ORDER BY period ASC`,
      tenantId,
      start,
      end,
    );

    const mapped = results.map((r) => ({
      period: r.period,
      revenue: Number(r.revenue),
      orderCount: Number(r.order_count),
    }));

    await this.redis.set(cacheKey, mapped, this.cacheTtlSeconds);

    return mapped;
  }

  /**
   * Revenue by category
   */
  async getRevenueByCategory(tenantId: string, query: AnalyticsQueryDto) {
    const { start, end } = getDateRange(query);

    const results: Array<{
      category_id: string;
      category_name: string;
      revenue: number;
      quantity: bigint;
    }> = await this.prisma.$queryRawUnsafe(
      `SELECT
        c.id as category_id,
        c.name::text as category_name,
        COALESCE(SUM(oi."totalPrice"::numeric), 0) as revenue,
        COALESCE(SUM(oi.quantity), 0) as quantity
      FROM order_items oi
      JOIN orders o ON oi."orderId" = o.id
      JOIN menu_items mi ON oi."menuItemId" = mi.id
      JOIN categories c ON mi."categoryId" = c.id
      WHERE o."tenantId" = $1
        AND o.status IN ('COMPLETED', 'PAID')
        AND o."createdAt" >= $2
        AND o."createdAt" <= $3
      GROUP BY c.id, c.name
      ORDER BY revenue DESC`,
      tenantId,
      start,
      end,
    );

    return results.map((r) => ({
      categoryId: r.category_id,
      categoryName: r.category_name,
      revenue: Number(r.revenue),
      quantity: Number(r.quantity),
    }));
  }

  /**
   * Peak hours heatmap: revenue + order count by hour and day-of-week
   */
  async getPeakHours(tenantId: string, query: AnalyticsQueryDto) {
    const { start, end } = getDateRange(query);

    const results: Array<{
      day_of_week: number;
      hour: number;
      order_count: bigint;
      revenue: number;
    }> = await this.prisma.$queryRawUnsafe(
      `SELECT
        EXTRACT(DOW FROM "createdAt")::int as day_of_week,
        EXTRACT(HOUR FROM "createdAt")::int as hour,
        COUNT(*) as order_count,
        COALESCE(SUM(total::numeric), 0) as revenue
      FROM orders
      WHERE "tenantId" = $1
        AND status IN ('COMPLETED', 'PAID')
        AND "createdAt" >= $2
        AND "createdAt" <= $3
      GROUP BY day_of_week, hour
      ORDER BY day_of_week, hour`,
      tenantId,
      start,
      end,
    );

    return results.map((r) => ({
      dayOfWeek: Number(r.day_of_week),
      hour: Number(r.hour),
      orderCount: Number(r.order_count),
      revenue: Number(r.revenue),
    }));
  }

  /**
   * Revenue comparison: current vs previous period
   */
  async getRevenueComparison(tenantId: string, query: AnalyticsQueryDto) {
    const currentRange = getDateRange(query);
    const previousRange = getPreviousDateRange(currentRange);

    const [current, previous] = await Promise.all([
      this.getRevenueSummary(tenantId, currentRange),
      this.getRevenueSummary(tenantId, previousRange),
    ]);

    const revenueChange =
      previous.totalRevenue > 0
        ? ((current.totalRevenue - previous.totalRevenue) /
            previous.totalRevenue) *
          100
        : 0;

    const orderChange =
      previous.totalOrders > 0
        ? ((current.totalOrders - previous.totalOrders) /
            previous.totalOrders) *
          100
        : 0;

    return {
      current,
      previous,
      revenueChange: Math.round(revenueChange * 100) / 100,
      orderChange: Math.round(orderChange * 100) / 100,
    };
  }

  /**
   * Customer analytics: top customers, frequency, average spend
   */
  async getCustomerAnalytics(tenantId: string, query: AnalyticsQueryDto) {
    const { start, end } = getDateRange(query);
    const limit = query.limit ?? 10;

    const topCustomers: Array<{
      customer_name: string;
      order_count: bigint;
      total_spent: number;
      last_order: Date;
    }> = await this.prisma.$queryRawUnsafe(
      `SELECT
        COALESCE("customerName", 'Walk-in') as customer_name,
        COUNT(*) as order_count,
        COALESCE(SUM(total::numeric), 0) as total_spent,
        MAX("createdAt") as last_order
      FROM orders
      WHERE "tenantId" = $1
        AND status IN ('COMPLETED', 'PAID')
        AND "createdAt" >= $2
        AND "createdAt" <= $3
        AND "customerName" IS NOT NULL
        AND "customerName" != ''
      GROUP BY "customerName"
      ORDER BY total_spent DESC
      LIMIT $4`,
      tenantId,
      start,
      end,
      limit,
    );

    const summary: Array<{
      total_customers: bigint;
      avg_order_value: number;
      avg_orders_per_customer: number;
    }> = await this.prisma.$queryRawUnsafe(
      `SELECT
        COUNT(DISTINCT "customerName") as total_customers,
        COALESCE(AVG(total::numeric), 0) as avg_order_value,
        CASE
          WHEN COUNT(DISTINCT "customerName") > 0
          THEN COUNT(*)::numeric / COUNT(DISTINCT "customerName")
          ELSE 0
        END as avg_orders_per_customer
      FROM orders
      WHERE "tenantId" = $1
        AND status IN ('COMPLETED', 'PAID')
        AND "createdAt" >= $2
        AND "createdAt" <= $3
        AND "customerName" IS NOT NULL
        AND "customerName" != ''`,
      tenantId,
      start,
      end,
    );

    return {
      topCustomers: topCustomers.map((c) => ({
        customerName: c.customer_name,
        orderCount: Number(c.order_count),
        totalSpent: Number(c.total_spent),
        lastOrder: c.last_order,
      })),
      summary: summary[0]
        ? {
            totalCustomers: Number(summary[0].total_customers),
            avgOrderValue:
              Math.round(Number(summary[0].avg_order_value) * 100) / 100,
            avgOrdersPerCustomer:
              Math.round(Number(summary[0].avg_orders_per_customer) * 100) /
              100,
          }
        : { totalCustomers: 0, avgOrderValue: 0, avgOrdersPerCustomer: 0 },
    };
  }

  /**
   * Staff performance: orders handled, revenue generated per user
   */
  async getStaffPerformance(tenantId: string, query: AnalyticsQueryDto) {
    const { start, end } = getDateRange(query);

    // Staff who processed payments
    const paymentStaff: Array<{
      user_id: string;
      first_name: string | null;
      last_name: string | null;
      email: string;
      payment_count: bigint;
      total_collected: number;
    }> = await this.prisma.$queryRawUnsafe(
      `SELECT
        u.id as user_id,
        u."firstName" as first_name,
        u."lastName" as last_name,
        u.email,
        COUNT(p.id) as payment_count,
        COALESCE(SUM(p.amount::numeric), 0) as total_collected
      FROM payments p
      JOIN users u ON p."createdBy" = u.id
      WHERE p."tenantId" = $1
        AND p."createdAt" >= $2
        AND p."createdAt" <= $3
      GROUP BY u.id, u."firstName", u."lastName", u.email
      ORDER BY total_collected DESC`,
      tenantId,
      start,
      end,
    );

    // Kitchen performance: average preparation time
    const kitchenPerf: Array<{
      avg_prep_time_minutes: number;
      total_items_prepared: bigint;
    }> = await this.prisma.$queryRawUnsafe(
      `SELECT
        COALESCE(AVG(EXTRACT(EPOCH FROM ("readyAt" - oi."createdAt")) / 60), 0) as avg_prep_time_minutes,
        COUNT(*) as total_items_prepared
      FROM order_items oi
      JOIN orders o ON oi."orderId" = o.id
      WHERE o."tenantId" = $1
        AND oi."readyAt" IS NOT NULL
        AND o."createdAt" >= $2
        AND o."createdAt" <= $3`,
      tenantId,
      start,
      end,
    );

    // Average order completion time
    const completionTime: Array<{
      avg_completion_minutes: number;
      completed_orders: bigint;
    }> = await this.prisma.$queryRawUnsafe(
      `SELECT
        COALESCE(AVG(EXTRACT(EPOCH FROM ("completedAt" - "createdAt")) / 60), 0) as avg_completion_minutes,
        COUNT(*) as completed_orders
      FROM orders
      WHERE "tenantId" = $1
        AND "completedAt" IS NOT NULL
        AND "createdAt" >= $2
        AND "createdAt" <= $3`,
      tenantId,
      start,
      end,
    );

    return {
      staff: paymentStaff.map((s) => ({
        userId: s.user_id,
        firstName: s.first_name,
        lastName: s.last_name,
        email: s.email,
        paymentCount: Number(s.payment_count),
        totalCollected: Number(s.total_collected),
      })),
      kitchenMetrics: kitchenPerf[0]
        ? {
            avgPrepTimeMinutes:
              Math.round(Number(kitchenPerf[0].avg_prep_time_minutes) * 100) /
              100,
            totalItemsPrepared: Number(kitchenPerf[0].total_items_prepared),
          }
        : { avgPrepTimeMinutes: 0, totalItemsPrepared: 0 },
      orderCompletion: completionTime[0]
        ? {
            avgCompletionMinutes:
              Math.round(
                Number(completionTime[0].avg_completion_minutes) * 100,
              ) / 100,
            completedOrders: Number(completionTime[0].completed_orders),
          }
        : { avgCompletionMinutes: 0, completedOrders: 0 },
    };
  }

  /**
   * Demand forecasting using simple moving average + trend
   * Uses last 30 days of data to predict next 7 days
   */
  async getDemandForecast(tenantId: string) {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 30);

    const dailyData: Array<{
      day: Date;
      order_count: bigint;
      revenue: number;
    }> = await this.prisma.$queryRawUnsafe(
      `SELECT
        date_trunc('day', "createdAt") as day,
        COUNT(*) as order_count,
        COALESCE(SUM(total::numeric), 0) as revenue
      FROM orders
      WHERE "tenantId" = $1
        AND status IN ('COMPLETED', 'PAID')
        AND "createdAt" >= $2
        AND "createdAt" <= $3
      GROUP BY day
      ORDER BY day ASC`,
      tenantId,
      start,
      end,
    );

    const values = dailyData.map((d) => ({
      day: d.day,
      orderCount: Number(d.order_count),
      revenue: Number(d.revenue),
    }));

    // Simple moving average with window of 7
    const windowSize = 7;
    const forecast: Array<{
      date: string;
      predictedOrders: number;
      predictedRevenue: number;
      confidence: number;
    }> = [];

    if (values.length >= windowSize) {
      // Calculate trend using linear regression on recent data
      const recentOrders = values.slice(-windowSize).map((v) => v.orderCount);
      const recentRevenue = values.slice(-windowSize).map((v) => v.revenue);

      const avgOrders =
        recentOrders.reduce((a, b) => a + b, 0) / recentOrders.length;
      const avgRevenue =
        recentRevenue.reduce((a, b) => a + b, 0) / recentRevenue.length;

      // Calculate trend slope
      let orderTrend = 0;
      let revenueTrend = 0;
      const mid = (windowSize - 1) / 2;
      let sumXX = 0;

      for (let i = 0; i < windowSize; i++) {
        const x = i - mid;
        orderTrend += x * recentOrders[i];
        revenueTrend += x * recentRevenue[i];
        sumXX += x * x;
      }

      if (sumXX > 0) {
        orderTrend /= sumXX;
        revenueTrend /= sumXX;
      }

      // Predict next 7 days
      for (let i = 1; i <= 7; i++) {
        const futureDate = new Date(end);
        futureDate.setDate(futureDate.getDate() + i);

        const predictedOrders = Math.max(
          0,
          Math.round(avgOrders + orderTrend * (mid + i)),
        );
        const predictedRevenue = Math.max(
          0,
          Math.round((avgRevenue + revenueTrend * (mid + i)) * 100) / 100,
        );

        // Confidence decreases further into the future
        const confidence = Math.max(50, Math.round(95 - i * 5));

        forecast.push({
          date: futureDate.toISOString().split('T')[0],
          predictedOrders,
          predictedRevenue,
          confidence,
        });
      }
    }

    return {
      historicalData: values,
      forecast,
      model: 'moving-average-trend',
      dataPoints: values.length,
    };
  }

  /**
   * Table utilization analytics
   */
  async getTableUtilization(tenantId: string, query: AnalyticsQueryDto) {
    const { start, end } = getDateRange(query);

    const results: Array<{
      table_id: string;
      table_number: string;
      capacity: number;
      order_count: bigint;
      total_revenue: number;
    }> = await this.prisma.$queryRawUnsafe(
      `SELECT
        t.id as table_id,
        t.number as table_number,
        t.capacity,
        COUNT(o.id) as order_count,
        COALESCE(SUM(o.total::numeric), 0) as total_revenue
      FROM tables t
      LEFT JOIN orders o ON o."tableId" = t.id
        AND o.status IN ('COMPLETED', 'PAID')
        AND o."createdAt" >= $2
        AND o."createdAt" <= $3
      WHERE t."tenantId" = $1
        AND t."deletedAt" IS NULL
        AND t."isActive" = true
      GROUP BY t.id, t.number, t.capacity
      ORDER BY total_revenue DESC`,
      tenantId,
      start,
      end,
    );

    return results.map((r) => ({
      tableId: r.table_id,
      tableNumber: r.table_number,
      capacity: r.capacity,
      orderCount: Number(r.order_count),
      totalRevenue: Number(r.total_revenue),
    }));
  }

  private async getRevenueSummary(tenantId: string, range: DateRange) {
    const result: Array<{
      total_orders: bigint;
      total_revenue: number;
      avg_order_value: number;
    }> = await this.prisma.$queryRawUnsafe(
      `SELECT
        COUNT(*) as total_orders,
        COALESCE(SUM(total::numeric), 0) as total_revenue,
        COALESCE(AVG(total::numeric), 0) as avg_order_value
      FROM orders
      WHERE "tenantId" = $1
        AND status IN ('COMPLETED', 'PAID')
        AND "createdAt" >= $2
        AND "createdAt" <= $3`,
      tenantId,
      range.start,
      range.end,
    );

    return result[0]
      ? {
          totalOrders: Number(result[0].total_orders),
          totalRevenue: Math.round(Number(result[0].total_revenue) * 100) / 100,
          avgOrderValue:
            Math.round(Number(result[0].avg_order_value) * 100) / 100,
        }
      : { totalOrders: 0, totalRevenue: 0, avgOrderValue: 0 };
  }
}
