import { Injectable } from '@nestjs/common';

import { MESSAGE_KEYS } from '../common/constants/message-keys';
import {
  AppConflictException,
  AppNotFoundException,
} from '../common/exceptions/app.exception';
import { type Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma';

import { type CreateTenantDto, type UpdateTenantDto } from './dto';

@Injectable()
export class TenantService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTenantDto) {
    const existing = await this.prisma.tenant.findUnique({
      where: { slug: dto.slug },
    });

    if (existing) {
      throw new AppConflictException(MESSAGE_KEYS.TENANT_SLUG_ALREADY_EXISTS, {
        slug: dto.slug,
      });
    }

    return this.prisma.tenant.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        settings: dto.settings as Prisma.InputJsonValue,
      },
    });
  }

  async findAll(includeDeleted = false) {
    const where = includeDeleted ? {} : { deletedAt: null };
    return this.prisma.tenant.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id, deletedAt: null },
    });

    if (!tenant) {
      throw new AppNotFoundException(MESSAGE_KEYS.TENANT_NOT_FOUND, { id });
    }

    return tenant;
  }

  async findBySlug(slug: string) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { slug, deletedAt: null },
    });

    if (!tenant) {
      throw new AppNotFoundException(MESSAGE_KEYS.TENANT_NOT_FOUND, { slug });
    }

    return tenant;
  }

  async update(id: string, dto: UpdateTenantDto) {
    await this.findOne(id);

    return this.prisma.tenant.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.settings && {
          settings: dto.settings as Prisma.InputJsonValue,
        }),
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.tenant.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
