import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';

import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { WebSocketGatewayService } from '../websocket';

@Injectable()
export class MonitoringService {
  private requestCount = 0;
  private errorCount = 0;
  private totalResponseTime = 0;

  constructor(
    private readonly prisma: PrismaService,
    private readonly wsGateway: WebSocketGatewayService,
    private readonly redis: RedisService,
  ) {}

  trackRequest(responseTimeMs: number, isError: boolean) {
    this.requestCount++;
    this.totalResponseTime += responseTimeMs;
    if (isError) {
      this.errorCount++;
    }
  }

  async getSystemStatus() {
    let databaseStatus: 'up' | 'down' = 'down';
    let responseTime = 0;

    try {
      const start = dayjs().valueOf();
      await this.prisma.$queryRawUnsafe('SELECT 1');
      responseTime = dayjs().valueOf() - start;
      databaseStatus = 'up';
    } catch {
      databaseStatus = 'down';
    }

    const memoryUsage = process.memoryUsage();
    const uptime = process.uptime();
    const websocketConnections = this.wsGateway.getConnectedClientsCount();
    const redisUp = await this.redis.ping();

    return {
      api: {
        status: 'up' as const,
        uptime:
          typeof uptime === 'number' && Number.isFinite(uptime) ? uptime : 0,
        pid: process.pid ?? 0,
        nodeVersion: process.version,
        platform: process.platform,
      },
      database: { status: databaseStatus, responseTime },
      memory: {
        rss: memoryUsage.rss,
        heapTotal: memoryUsage.heapTotal,
        heapUsed: memoryUsage.heapUsed,
        external: memoryUsage.external,
      },
      websockets: {
        connections: websocketConnections,
      },
      redis: {
        status: redisUp ? 'up' : 'down',
      },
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
    const now = dayjs().toDate();

    const activeTokens = await this.prisma.refreshToken.findMany({
      where: {
        revokedAt: null,
        expiresAt: { gt: now },
      },
      distinct: ['userId'],
      select: { userId: true },
    });

    return {
      count: activeTokens.length,
      timestamp: dayjs().toISOString(),
    };
  }

  private generateTimeSeries() {
    const now = dayjs();
    const points: Array<{
      timestamp: string;
      requests: number;
      responseTime: number;
      errors: number;
    }> = [];

    for (let i = 23; i >= 0; i--) {
      const pointTime = now.subtract(i, 'hour');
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
