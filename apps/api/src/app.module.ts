import { Module } from '@nestjs/common';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { LinksModule } from './links/links.module';
import { PrismaModule } from './prisma';
import { TenantModule } from './tenant';
import { UserModule } from './user';

@Module({
  imports: [PrismaModule, LinksModule, TenantModule, UserModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
