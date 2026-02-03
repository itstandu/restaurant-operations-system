import { Injectable } from '@nestjs/common';

import { MESSAGE_KEYS } from '../common/constants/message-keys';
import {
  AppConflictException,
  AppForbiddenException,
  AppNotFoundException,
} from '../common/exceptions/app.exception';
import { PrismaService } from '../prisma';

import { type CreateRoleDto, type UpdateRoleDto } from './dto';

const ROLE_INCLUDE = {
  rolePermissions: {
    include: { permission: true },
  },
};

@Injectable()
export class RoleService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateRoleDto) {
    const existing = await this.prisma.role.findFirst({
      where: { tenantId: dto.tenantId, name: dto.name },
    });

    if (existing) {
      throw new AppConflictException(MESSAGE_KEYS.ROLE_NAME_ALREADY_EXISTS, {
        name: dto.name,
      });
    }

    return this.prisma.role.create({
      data: {
        name: dto.name,
        description: dto.description,
        tenantId: dto.tenantId,
        isSystemRole: dto.isSystemRole ?? false,
        ...(dto.permissionIds?.length && {
          rolePermissions: {
            create: dto.permissionIds.map((permissionId) => ({ permissionId })),
          },
        }),
      },
      include: ROLE_INCLUDE,
    });
  }

  async findAll(tenantId: string) {
    return this.prisma.role.findMany({
      where: { tenantId },
      include: ROLE_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, tenantId: string) {
    const role = await this.prisma.role.findFirst({
      where: { id, tenantId },
      include: ROLE_INCLUDE,
    });

    if (!role) {
      throw new AppNotFoundException(MESSAGE_KEYS.ROLE_NOT_FOUND, { id });
    }

    return role;
  }

  private validateNotSystemRole(
    role: { isSystemRole: boolean },
    action: string,
  ) {
    if (role.isSystemRole) {
      const messageKey =
        action === 'modified'
          ? MESSAGE_KEYS.ROLE_SYSTEM_CANNOT_UPDATE
          : MESSAGE_KEYS.ROLE_SYSTEM_CANNOT_DELETE;
      throw new AppForbiddenException(messageKey);
    }
  }

  private async validateRoleNameUnique(
    name: string,
    tenantId: string,
    excludeCurrentName?: string,
  ) {
    if (name === excludeCurrentName) return;

    const existing = await this.prisma.role.findFirst({
      where: { tenantId, name },
    });

    if (existing) {
      throw new AppConflictException(MESSAGE_KEYS.ROLE_NAME_ALREADY_EXISTS, {
        name,
      });
    }
  }

  async update(id: string, tenantId: string, dto: UpdateRoleDto) {
    const role = await this.findOne(id, tenantId);
    this.validateNotSystemRole(role, 'modified');

    if (dto.name) {
      await this.validateRoleNameUnique(dto.name, tenantId, role.name);
    }

    if (dto.permissionIds) {
      await this.prisma.rolePermission.deleteMany({ where: { roleId: id } });
      if (dto.permissionIds.length > 0) {
        await this.prisma.rolePermission.createMany({
          data: dto.permissionIds.map((permissionId) => ({
            roleId: id,
            permissionId,
          })),
        });
      }
    }

    return this.prisma.role.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
      },
      include: ROLE_INCLUDE,
    });
  }

  async remove(id: string, tenantId: string) {
    const role = await this.findOne(id, tenantId);
    this.validateNotSystemRole(role, 'deleted');

    await this.prisma.rolePermission.deleteMany({ where: { roleId: id } });
    await this.prisma.userRole.deleteMany({ where: { roleId: id } });

    return this.prisma.role.delete({ where: { id } });
  }
}
