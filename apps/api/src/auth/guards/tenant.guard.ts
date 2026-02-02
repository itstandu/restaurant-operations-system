import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';

import { PrismaService } from '../../prisma';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    // Get tenantId from JWT payload (authenticated user) or header
    const tenantId = request.user?.tenantId || request.headers['x-tenant-id'];

    if (!tenantId) {
      throw new BadRequestException(
        'Tenant ID is required. Provide it via x-tenant-id header or authenticate.',
      );
    }

    // Verify tenant exists and is active
    const tenant = await this.prisma.tenant.findFirst({
      where: {
        id: tenantId,
        isActive: true,
        deletedAt: null,
      },
    });

    if (!tenant) {
      throw new BadRequestException('Invalid or inactive tenant');
    }

    // Attach tenant context to request
    request.tenantId = tenantId;
    request.tenant = tenant;

    return true;
  }
}
