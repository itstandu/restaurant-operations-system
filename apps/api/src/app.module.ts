import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth';
import { CategoryModule } from './category';
import { KitchenModule } from './kitchen';
import { MenuItemModule } from './menu-item';
import { OrderModule } from './order';
import { PermissionModule } from './permission';
import { PrismaModule } from './prisma';
import { QRCodeModule } from './qr-code';
import { RoleModule } from './role';
import { TableModule } from './table';
import { TenantModule } from './tenant';
import { UserModule } from './user';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),
    PrismaModule,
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
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
