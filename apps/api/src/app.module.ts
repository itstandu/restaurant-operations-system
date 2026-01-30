import { Module } from '@nestjs/common';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { LinksModule } from './links/links.module';
import { PrismaModule } from './prisma';
import { TenantModule } from './tenant';

@Module({
  imports: [PrismaModule, LinksModule, TenantModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
