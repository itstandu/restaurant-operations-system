import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';

import { MESSAGE_KEYS } from '../common/constants/message-keys';
import {
  AppBadRequestException,
  AppConflictException,
  AppNotFoundException,
} from '../common/exceptions/app.exception';
import { PrismaService } from '../prisma';

import { CreateTableDto, UpdateTableDto } from './dto';

const TABLE_INCLUDE = {
  qrCode: true,
};

@Injectable()
export class TableService {
  constructor(private readonly prisma: PrismaService) {}

  private async validateTableNumberUnique(
    number: string,
    tenantId: string,
    excludeId?: string,
  ) {
    const existing = await this.prisma.table.findFirst({
      where: {
        tenantId,
        number,
        ...(excludeId && { id: { not: excludeId } }),
        deletedAt: null,
      },
    });

    if (existing) {
      throw new AppConflictException(MESSAGE_KEYS.TABLE_NUMBER_ALREADY_EXISTS, {
        number,
      });
    }
  }

  async create(dto: CreateTableDto) {
    if (!dto.tenantId) {
      throw new AppBadRequestException(MESSAGE_KEYS.TENANT_REQUIRED);
    }

    await this.validateTableNumberUnique(dto.number, dto.tenantId);

    return this.prisma.table.create({
      data: {
        number: dto.number,
        capacity: dto.capacity,
        tenantId: dto.tenantId,
      },
    });
  }

  async findAll(tenantId: string) {
    return this.prisma.table.findMany({
      where: {
        tenantId,
        deletedAt: null,
      },
      include: TABLE_INCLUDE,
      orderBy: [{ number: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async findOne(id: string, tenantId: string) {
    const table = await this.prisma.table.findFirst({
      where: {
        id,
        tenantId,
        deletedAt: null,
      },
      include: TABLE_INCLUDE,
    });

    if (!table) {
      throw new AppNotFoundException(MESSAGE_KEYS.TABLE_NOT_FOUND, { id });
    }

    return table;
  }

  async update(id: string, tenantId: string, dto: UpdateTableDto) {
    await this.findOne(id, tenantId);

    if (dto.number) {
      await this.validateTableNumberUnique(dto.number, tenantId, id);
    }

    return this.prisma.table.update({
      where: { id },
      data: dto,
      include: TABLE_INCLUDE,
    });
  }

  async remove(id: string, tenantId: string) {
    await this.findOne(id, tenantId);

    return this.prisma.table.update({
      where: { id },
      data: { deletedAt: dayjs().toDate() },
    });
  }
}
