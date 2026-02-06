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
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 1000, limit: 10 },
      { name: 'medium', ttl: 10000, limit: 50 },
      { name: 'long', ttl: 60000, limit: 200 },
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
    ReportsModule,
    PromotionModule,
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
