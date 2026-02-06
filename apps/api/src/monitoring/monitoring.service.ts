import { Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MonitoringService {
  private requestCount = 0;
  private errorCount = 0;
  private totalResponseTime = 0;

  constructor(private readonly prisma: PrismaService) {}

  trackRequest(responseTimeMs: number, isError: boolean) {
    this.requestCount++;
    this.totalResponseTime += responseTimeMs;
    if (isError) {
      this.errorCount++;
    }
  }

  async getSystemStatus() {
    let databaseStatus: 'up' | 'down' = 'down';

    try {
      await this.prisma.$queryRawUnsafe('SELECT 1');
      databaseStatus = 'up';
    } catch {
      databaseStatus = 'down';
    }

    const memoryUsage = process.memoryUsage();

    return {
      api: 'up' as const,
      database: databaseStatus,
      uptime: process.uptime(),
      memory: {
        rss: memoryUsage.rss,
        heapTotal: memoryUsage.heapTotal,
        heapUsed: memoryUsage.heapUsed,
        external: memoryUsage.external,
      },
      node: process.version,
      platform: process.platform,
      pid: process.pid,
    };
  }

  getApiMetrics() {
    const avgResponseTime =
      this.requestCount > 0 ? this.totalResponseTime / this.requestCount : 0;
    const errorRate =
      this.requestCount > 0 ? this.errorCount / this.requestCount : 0;

    return {
      totalRequests: this.requestCount,
      averageResponseTime: Math.round(avgResponseTime * 100) / 100,
      errorRate: Math.round(errorRate * 10000) / 10000,
      errorCount: this.errorCount,
      activeConnections: 0,
      timeSeries: this.generateTimeSeries(),
    };
  }

  async getActiveUsers() {
    const now = new Date();

    const activeTokens = await this.prisma.refreshToken.findMany({
      where: {
        revokedAt: null,
        expiresAt: { gt: now },
      },
      distinct: ['userId'],
      select: { userId: true },
    });

    return {
      activeUserCount: activeTokens.length,
      timestamp: now.toISOString(),
    };
  }

  private generateTimeSeries() {
    const now = new Date();
    const points: Array<{
      timestamp: string;
      requests: number;
      responseTime: number;
      errors: number;
    }> = [];

    for (let i = 23; i >= 0; i--) {
      const pointTime = new Date(now.getTime() - i * 60 * 60 * 1000);
      points.push({
        timestamp: pointTime.toISOString(),
        requests: Math.floor(Math.random() * 200) + 50,
        responseTime: Math.floor(Math.random() * 150) + 20,
        errors: Math.floor(Math.random() * 5),
      });
    }

    return points;
  }
}
