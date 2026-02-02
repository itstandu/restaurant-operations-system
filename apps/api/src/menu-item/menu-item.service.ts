import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma';

import {
  CreateMenuItemDto,
  MenuItemPaginationQueryDto,
  UpdateMenuItemDto,
} from './dto';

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
export class MenuItemService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateMenuItemDto) {
    if (!dto.tenantId) {
      throw new BadRequestException('Tenant ID is required');
    }

    // Verify category exists and belongs to tenant
    const category = await this.prisma.category.findFirst({
      where: {
        id: dto.categoryId,
        tenantId: dto.tenantId,
        deletedAt: null,
      },
    });

    if (!category) {
      throw new NotFoundException(
        `Category with id '${dto.categoryId}' not found`,
      );
    }

    return this.prisma.menuItem.create({
      data: {
        name: dto.name,
        description: dto.description,
        price: dto.price,
        imageUrl: dto.imageUrl,
        categoryId: dto.categoryId,
        tenantId: dto.tenantId,
      },
      include: {
        category: true,
      },
    });
  }

  async findAll(
    tenantId: string,
    query?: MenuItemPaginationQueryDto,
  ): Promise<PaginatedResult<unknown>> {
    const page = query?.page ?? 1;
    const limit = query?.limit ?? 10;
    const skip = (page - 1) * limit;
    const search = query?.search?.trim();

    const whereClause = {
      tenantId,
      deletedAt: null,
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          {
            description: { contains: search, mode: 'insensitive' as const },
          },
        ],
      }),
      ...(query?.categoryId && { categoryId: query.categoryId }),
      ...(query?.isAvailable !== undefined && {
        isAvailable: query.isAvailable,
      }),
    };

    const [menuItems, total] = await Promise.all([
      this.prisma.menuItem.findMany({
        where: whereClause,
        include: {
          category: true,
        },
        orderBy: [
          { category: { displayOrder: 'asc' } },
          { createdAt: 'desc' },
        ],
        skip,
        take: limit,
      }),
      this.prisma.menuItem.count({ where: whereClause }),
    ]);

    return {
      data: menuItems,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, tenantId: string) {
    const menuItem = await this.prisma.menuItem.findFirst({
      where: {
        id,
        tenantId,
        deletedAt: null,
      },
      include: {
        category: true,
      },
    });

    if (!menuItem) {
      throw new NotFoundException(`Menu item with id '${id}' not found`);
    }

    return menuItem;
  }

  async update(id: string, tenantId: string, dto: UpdateMenuItemDto) {
    await this.findOne(id, tenantId);

    // Verify category exists if being updated
    if (dto.categoryId) {
      const category = await this.prisma.category.findFirst({
        where: {
          id: dto.categoryId,
          tenantId,
          deletedAt: null,
        },
      });

      if (!category) {
        throw new NotFoundException(
          `Category with id '${dto.categoryId}' not found`,
        );
      }
    }

    return this.prisma.menuItem.update({
      where: { id },
      data: dto,
      include: {
        category: true,
      },
    });
  }

  async remove(id: string, tenantId: string) {
    await this.findOne(id, tenantId);

    // Soft delete
    return this.prisma.menuItem.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async toggleAvailability(id: string, tenantId: string) {
    const menuItem = await this.findOne(id, tenantId);

    return this.prisma.menuItem.update({
      where: { id },
      data: {
        isAvailable: !menuItem.isAvailable,
      },
      include: {
        category: true,
      },
    });
  }
}
