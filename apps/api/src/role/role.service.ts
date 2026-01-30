import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma';

import { type CreateRoleDto, type UpdateRoleDto } from './dto';

@Injectable()
export class RoleService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateRoleDto) {
    const existing = await this.prisma.role.findFirst({
      where: { tenantId: dto.tenantId, name: dto.name },
    });

    if (existing) {
      throw new ConflictException(
        `Role with name '${dto.name}' already exists in this tenant`,
      );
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
      include: {
        rolePermissions: {
          include: { permission: true },
        },
      },
    });
  }

  async findAll(tenantId: string) {
    return this.prisma.role.findMany({
      where: { tenantId },
      include: {
        rolePermissions: {
          include: { permission: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, tenantId: string) {
    const role = await this.prisma.role.findFirst({
      where: { id, tenantId },
      include: {
        rolePermissions: {
          include: { permission: true },
        },
      },
    });

    if (!role) {
      throw new NotFoundException(`Role with id '${id}' not found`);
    }

    return role;
  }

  async update(id: string, tenantId: string, dto: UpdateRoleDto) {
    const role = await this.findOne(id, tenantId);

    if (role.isSystemRole) {
      throw new ForbiddenException('System roles cannot be modified');
    }

    // Check name uniqueness if name is being updated
    if (dto.name && dto.name !== role.name) {
      const existing = await this.prisma.role.findFirst({
        where: { tenantId, name: dto.name },
      });

      if (existing) {
        throw new ConflictException(
          `Role with name '${dto.name}' already exists in this tenant`,
        );
      }
    }

    // Update permissions if provided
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
      include: {
        rolePermissions: {
          include: { permission: true },
        },
      },
    });
  }

  async remove(id: string, tenantId: string) {
    const role = await this.findOne(id, tenantId);

    if (role.isSystemRole) {
      throw new ForbiddenException('System roles cannot be deleted');
    }

    // Delete role permissions first, then the role
    await this.prisma.rolePermission.deleteMany({ where: { roleId: id } });
    await this.prisma.userRole.deleteMany({ where: { roleId: id } });

    return this.prisma.role.delete({ where: { id } });
  }
}
