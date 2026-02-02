import { Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma';

@Injectable()
export class PermissionService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.permission.findMany({
      orderBy: [{ resource: 'asc' }, { action: 'asc' }],
    });
  }

  async findByIds(ids: string[]) {
    return this.prisma.permission.findMany({
      where: { id: { in: ids } },
    });
  }

  async findByResourceAction(resource: string, action: string) {
    return this.prisma.permission.findUnique({
      where: { resource_action: { resource, action } },
    });
  }
}
