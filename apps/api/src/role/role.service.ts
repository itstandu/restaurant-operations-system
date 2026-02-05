import { Injectable } from '@nestjs/common';

import { MESSAGE_KEYS } from '../common/constants/message-keys';
import {
  AppBadRequestException,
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

function pickNameKey(name: Record<string, string>): string {
  return name['vi'] ?? name['en'] ?? Object.values(name)[0] ?? '';
}

@Injectable()
export class RoleService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateRoleDto) {
    if (!dto.name || Object.keys(dto.name).length === 0) {
      throw new AppBadRequestException(MESSAGE_KEYS.REQUIRED_FIELD, {
        field: 'name',
      });
    }
    const key = pickNameKey(dto.name);
    const all = await this.prisma.role.findMany({
      where: { tenantId: dto.tenantId },
      select: { id: true, name: true },
    });
    const duplicate = all.some(
      (r) => pickNameKey(r.name as Record<string, string>) === key,
    );
    if (duplicate) {
      throw new AppConflictException(MESSAGE_KEYS.ROLE_NAME_ALREADY_EXISTS, {
        name: key,
      });
    }

    return this.prisma.role.create({
      data: {
        name: dto.name as object,
        description: (dto.description ?? undefined) as object | undefined,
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
    name: Record<string, string>,
    tenantId: string,
    excludeKey: string,
  ) {
    const key = pickNameKey(name);
    if (key === excludeKey) return;
    const all = await this.prisma.role.findMany({
      where: { tenantId },
      select: { id: true, name: true },
    });
    const duplicate = all.some(
      (r) => pickNameKey(r.name as Record<string, string>) === key,
    );
    if (duplicate) {
      throw new AppConflictException(MESSAGE_KEYS.ROLE_NAME_ALREADY_EXISTS, {
        name: key,
      });
    }
  }

  async update(id: string, tenantId: string, dto: UpdateRoleDto) {
    const role = await this.findOne(id, tenantId);
    this.validateNotSystemRole(role, 'modified');

    const currentKey = pickNameKey(role.name as Record<string, string>);
    if (dto.name && Object.keys(dto.name).length > 0) {
      await this.validateRoleNameUnique(dto.name, tenantId, currentKey);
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

    const data: Parameters<typeof this.prisma.role.update>[0]['data'] = {};
    if (dto.name !== undefined) data.name = dto.name as object;
    if (dto.description !== undefined) {
      data.description = dto.description as object | null;
    }
    return this.prisma.role.update({
      where: { id },
      data,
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

  async duplicate(id: string, tenantId: string) {
    const sourceRole = await this.findOne(id, tenantId);

    const sourceName = sourceRole.name as Record<string, string>;
    const newName: Record<string, string> = {};
    for (const [locale, text] of Object.entries(sourceName)) {
      newName[locale] = `${text} (Copy)`;
    }

    const permissionIds =
      sourceRole.rolePermissions?.map((rp) => rp.permissionId) ?? [];

    return this.create({
      tenantId,
      name: newName,
      description: sourceRole.description as Record<string, string> | undefined,
      permissionIds,
      isSystemRole: false,
    });
  }

  async getStatistics(id: string, tenantId: string) {
    const role = await this.findOne(id, tenantId);

    const userCount = await this.prisma.userRole.count({
      where: { roleId: id },
    });

    const permissionCount = role.rolePermissions?.length ?? 0;

    return {
      roleId: id,
      roleName: role.name,
      userCount,
      permissionCount,
      isSystemRole: role.isSystemRole,
      createdAt: role.createdAt,
    };
  }
}
