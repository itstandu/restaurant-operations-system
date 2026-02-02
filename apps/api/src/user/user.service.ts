import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../prisma';

import {
  type CreateUserDto,
  type PaginationQueryDto,
  type UpdateUserDto,
} from './dto';

const SALT_ROUNDS = 10;

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    const existing = await this.prisma.user.findFirst({
      where: { tenantId: dto.tenantId, email: dto.email, deletedAt: null },
    });

    if (existing) {
      throw new ConflictException(
        `User with email '${dto.email}' already exists in this tenant`,
      );
    }

    // Validate that all roleIds belong to the tenant
    if (dto.roleIds?.length) {
      await this.validateRolesBelongToTenant(dto.roleIds, dto.tenantId);
    }

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        tenantId: dto.tenantId,
        ...(dto.roleIds?.length && {
          userRoles: {
            create: dto.roleIds.map((roleId) => ({ roleId })),
          },
        }),
      },
      include: {
        userRoles: {
          include: { role: true },
        },
      },
    });

    return this.excludePassword(user);
  }

  async findAll(tenantId: string, query?: PaginationQueryDto) {
    const page = query?.page ?? 1;
    const limit = query?.limit ?? 10;
    const skip = (page - 1) * limit;
    const search = query?.search?.trim();

    const whereClause = {
      tenantId,
      deletedAt: null,
      ...(search && {
        OR: [
          { email: { contains: search, mode: 'insensitive' as const } },
          { firstName: { contains: search, mode: 'insensitive' as const } },
          { lastName: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
    };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where: whereClause,
        include: {
          userRoles: {
            include: { role: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.user.count({ where: whereClause }),
    ]);

    return {
      data: users.map((user) => this.excludePassword(user)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, tenantId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        userRoles: {
          include: { role: true },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`User with id '${id}' not found`);
    }

    return this.excludePassword(user);
  }

  async findByEmail(email: string, tenantId: string) {
    return this.prisma.user.findFirst({
      where: { email, tenantId, deletedAt: null },
      include: {
        userRoles: {
          include: {
            role: {
              include: { rolePermissions: { include: { permission: true } } },
            },
          },
        },
      },
    });
  }

  /**
   * Find user by email across all tenants (for login without tenantId)
   * Since email is unique per tenant, we find the first active user with this email
   */
  async findByEmailGlobal(email: string) {
    return this.prisma.user.findFirst({
      where: { email, deletedAt: null },
      include: {
        tenant: true,
        userRoles: {
          include: {
            role: {
              include: { rolePermissions: { include: { permission: true } } },
            },
          },
        },
      },
    });
  }

  async update(id: string, tenantId: string, dto: UpdateUserDto) {
    await this.findOne(id, tenantId);

    // Validate that all roleIds belong to the tenant
    if (dto.roleIds?.length) {
      await this.validateRolesBelongToTenant(dto.roleIds, tenantId);
    }

    const data: Record<string, unknown> = {};

    if (dto.password) {
      data.passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    }
    if (dto.firstName !== undefined) data.firstName = dto.firstName;
    if (dto.lastName !== undefined) data.lastName = dto.lastName;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    // Update roles if provided
    if (dto.roleIds) {
      await this.prisma.userRole.deleteMany({ where: { userId: id } });
      if (dto.roleIds.length > 0) {
        await this.prisma.userRole.createMany({
          data: dto.roleIds.map((roleId) => ({ userId: id, roleId })),
        });
      }
    }

    const user = await this.prisma.user.update({
      where: { id },
      data,
      include: {
        userRoles: {
          include: { role: true },
        },
      },
    });

    return this.excludePassword(user);
  }

  async remove(id: string, tenantId: string) {
    await this.findOne(id, tenantId);

    // Soft delete
    return this.prisma.user.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  private excludePassword<T extends { passwordHash: string }>(
    user: T,
  ): Omit<T, 'passwordHash'> {
    const { passwordHash: _password, ...userWithoutPassword } = user;
    void _password;
    return userWithoutPassword;
  }

  /**
   * Validate that all role IDs belong to the specified tenant.
   * Prevents cross-tenant role assignment vulnerabilities.
   */
  private async validateRolesBelongToTenant(
    roleIds: string[],
    tenantId: string,
  ): Promise<void> {
    const roles = await this.prisma.role.findMany({
      where: {
        id: { in: roleIds },
        tenantId,
      },
      select: { id: true },
    });

    const foundRoleIds = new Set(roles.map((r) => r.id));
    const invalidRoleIds = roleIds.filter((id) => !foundRoleIds.has(id));

    if (invalidRoleIds.length > 0) {
      throw new BadRequestException(
        `Invalid role IDs: ${invalidRoleIds.join(', ')}. Roles must belong to the current tenant.`,
      );
    }
  }
}
