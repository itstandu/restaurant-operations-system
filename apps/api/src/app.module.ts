import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { WinstonModule } from 'nest-winston';

import { AlertModule } from './alerts';
import { AnalyticsModule } from './analytics';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuditLogModule } from './audit-log';
import { AuthModule } from './auth';
import { CategoryModule } from './category';
import { AuditInterceptor } from './common/interceptors/audit.interceptor';
import { createWinstonConfig } from './common/logger';
import { EventsModule } from './events';
import { HealthModule } from './health';
import { KitchenModule } from './kitchen';
import { MenuItemModule } from './menu-item';
import { MetricsModule } from './metrics';
import { MonitoringModule } from './monitoring';
import { OrderModule } from './order';
import { PaymentModule } from './payment';
import { PermissionModule } from './permission';
import { PrismaModule } from './prisma';
import { PromotionModule } from './promotion';
import { QRCodeModule } from './qr-code';
import { ReportsModule } from './reports';
import { RoleModule } from './role';
import { TableModule } from './table';
import { TenantModule } from './tenant';
import { UserModule } from './user';
import { WebSocketModule } from './websocket';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    WinstonModule.forRoot(createWinstonConfig()),
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 1000, limit: 10 },
      { name: 'medium', ttl: 10000, limit: 50 },
      { name: 'long', ttl: 60000, limit: 200 },
    ]),
    PrismaModule,
    MetricsModule,
    HealthModule,
    AuditLogModule,
    AnalyticsModule,
    WebSocketModule,
    EventsModule,
    TenantModule,
    UserModule,
    AuthModule,
    RoleModule,
    PermissionModule,
    CategoryModule,
    MenuItemModule,
    TableModule,
    QRCodeModule,
    OrderModule,
    KitchenModule,
    PaymentModule,
    ReportsModule,
    PromotionModule,
    MonitoringModule,
    AlertModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditInterceptor,
    },
  ],
})
export class AppModule {}
