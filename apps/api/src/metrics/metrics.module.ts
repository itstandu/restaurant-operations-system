import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import {
  makeCounterProvider,
  makeGaugeProvider,
  makeHistogramProvider,
  PrometheusModule,
} from '@willsoto/nestjs-prometheus';

import { MetricsInterceptor } from '../common/interceptors/metrics.interceptor';

@Module({
  imports: [
    PrometheusModule.register({
      path: '/metrics',
      defaultMetrics: {
        enabled: true,
      },
    }),
  ],
  providers: [
    makeCounterProvider({
      name: 'http_requests_total',
      help: 'Total number of HTTP requests',
      labelNames: ['method', 'path', 'status'],
    }),
    makeHistogramProvider({
      name: 'http_request_duration_seconds',
      help: 'HTTP request duration in seconds',
      labelNames: ['method', 'path', 'status'],
      buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
    }),
    makeGaugeProvider({
      name: 'http_active_requests',
      help: 'Number of active HTTP requests',
      labelNames: ['method', 'path'],
    }),
    makeCounterProvider({
      name: 'order_created_total',
      help: 'Total number of orders created',
      labelNames: ['tenant_id'],
    }),
    makeCounterProvider({
      name: 'order_completed_total',
      help: 'Total number of orders completed',
      labelNames: ['tenant_id'],
    }),
    makeCounterProvider({
      name: 'payment_processed_total',
      help: 'Total number of payments processed',
      labelNames: ['tenant_id', 'method'],
    }),
    makeHistogramProvider({
      name: 'order_processing_duration_seconds',
      help: 'Order processing duration from creation to completion',
      labelNames: ['tenant_id'],
      buckets: [60, 300, 600, 900, 1200, 1800, 3600],
    }),
    makeGaugeProvider({
      name: 'websocket_connections_active',
      help: 'Number of active WebSocket connections',
      labelNames: ['tenant_id'],
    }),
    makeGaugeProvider({
      name: 'database_pool_active_connections',
      help: 'Number of active database pool connections',
    }),
    MetricsInterceptor,
    {
      provide: APP_INTERCEPTOR,
      useClass: MetricsInterceptor,
    },
  ],
  exports: [MetricsInterceptor, PrometheusModule],
})
export class MetricsModule {}
