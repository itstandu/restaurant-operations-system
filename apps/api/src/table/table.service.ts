import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma';

import { CreateTableDto, UpdateTableDto } from './dto';

const TABLE_INCLUDE = {
  qrCode: true,
};

@Injectable()
export class TableService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTableDto) {
    if (!dto.tenantId) {
      throw new BadRequestException('Tenant ID is required');
    }

    const existing = await this.prisma.table.findFirst({
      where: {
        tenantId: dto.tenantId,
        number: dto.number,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException(
        `Table with number '${dto.number}' already exists in this tenant`,
      );
    }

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
      throw new NotFoundException(`Table with id '${id}' not found`);
    }

    return table;
  }

  async update(id: string, tenantId: string, dto: UpdateTableDto) {
    await this.findOne(id, tenantId);

    if (dto.number) {
      const existing = await this.prisma.table.findFirst({
        where: {
          tenantId,
          number: dto.number,
          id: { not: id },
          deletedAt: null,
        },
      });

      if (existing) {
        throw new ConflictException(
          `Table with number '${dto.number}' already exists in this tenant`,
        );
      }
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
      data: { deletedAt: new Date() },
    });
  }
}
