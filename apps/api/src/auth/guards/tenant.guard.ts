import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

import { MESSAGE_KEYS } from '../../common/constants/message-keys';
import { AppBadRequestException } from '../../common/exceptions/app.exception';
import { PrismaService } from '../../prisma';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const tenantId = request.user?.tenantId || request.headers['x-tenant-id'];

    if (!tenantId) {
      throw new AppBadRequestException(MESSAGE_KEYS.TENANT_REQUIRED);
    }

    const tenant = await this.prisma.tenant.findFirst({
      where: {
        id: tenantId,
        isActive: true,
        deletedAt: null,
      },
    });

    if (!tenant) {
      throw new AppBadRequestException(MESSAGE_KEYS.TENANT_INVALID);
    }

    request.tenantId = tenantId;
    request.tenant = tenant;

    return true;
  }
}
