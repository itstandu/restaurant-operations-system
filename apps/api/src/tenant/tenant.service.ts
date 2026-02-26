import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';

import { MESSAGE_KEYS } from '../common/constants/message-keys';
import {
  AppBadRequestException,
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

    if (!dto.name || Object.keys(dto.name).length === 0) {
      throw new AppBadRequestException(MESSAGE_KEYS.REQUIRED_FIELD, {
        field: 'name',
      });
    }
    return this.prisma.tenant.create({
      data: {
        name: dto.name as Prisma.InputJsonValue,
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

    const data: Parameters<typeof this.prisma.tenant.update>[0]['data'] = {};
    if (dto.name !== undefined) data.name = dto.name as Prisma.InputJsonValue;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.settings !== undefined) {
      data.settings = dto.settings as Prisma.InputJsonValue;
    }
    return this.prisma.tenant.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.tenant.update({
      where: { id },
      data: { deletedAt: dayjs().toDate() },
    });
  }
}
