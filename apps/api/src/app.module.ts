import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth';
import { CategoryModule } from './category';
import { EventsModule } from './events';
import { KitchenModule } from './kitchen';
import { MenuItemModule } from './menu-item';
import { OrderModule } from './order';
import { PaymentModule } from './payment';
import { PermissionModule } from './permission';
import { PrismaModule } from './prisma';
import { QRCodeModule } from './qr-code';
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
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 1000, // 1 second
        limit: 10, // 10 requests per second
      },
      {
        name: 'medium',
        ttl: 10000, // 10 seconds
        limit: 50, // 50 requests per 10 seconds
      },
      {
        name: 'long',
        ttl: 60000, // 1 minute
        limit: 200, // 200 requests per minute
      },
    ]),
    PrismaModule,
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
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
