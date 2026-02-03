import { Injectable } from '@nestjs/common';

import { MESSAGE_KEYS } from '../common/constants/message-keys';
import {
  AppBadRequestException,
  AppNotFoundException,
} from '../common/exceptions/app.exception';
import { PaginatedResult } from '../common/types/pagination.types';
import { PrismaService } from '../prisma';

import {
  CreateMenuItemDto,
  MenuItemPaginationQueryDto,
  UpdateMenuItemDto,
} from './dto';

const MENU_ITEM_INCLUDE = {
  category: true,
};

@Injectable()
export class MenuItemService {
  constructor(private readonly prisma: PrismaService) {}

  private async validateCategory(categoryId: string, tenantId: string) {
    const category = await this.prisma.category.findFirst({
      where: {
        id: categoryId,
        tenantId,
        deletedAt: null,
      },
    });

    if (!category) {
      throw new AppNotFoundException(
        MESSAGE_KEYS.MENU_ITEM_CATEGORY_NOT_FOUND,
        {
          categoryId,
        },
      );
    }
  }

  async create(dto: CreateMenuItemDto) {
    if (!dto.tenantId) {
      throw new AppBadRequestException(MESSAGE_KEYS.TENANT_REQUIRED);
    }

    await this.validateCategory(dto.categoryId, dto.tenantId);

    return this.prisma.menuItem.create({
      data: {
        name: dto.name,
        description: dto.description,
        price: dto.price,
        imageUrl: dto.imageUrl,
        categoryId: dto.categoryId,
        tenantId: dto.tenantId,
      },
      include: MENU_ITEM_INCLUDE,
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
        include: MENU_ITEM_INCLUDE,
        orderBy: [{ category: { displayOrder: 'asc' } }, { createdAt: 'desc' }],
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
      include: MENU_ITEM_INCLUDE,
    });

    if (!menuItem) {
      throw new AppNotFoundException(MESSAGE_KEYS.MENU_ITEM_NOT_FOUND, { id });
    }

    return menuItem;
  }

  async update(id: string, tenantId: string, dto: UpdateMenuItemDto) {
    await this.findOne(id, tenantId);

    if (dto.categoryId) {
      await this.validateCategory(dto.categoryId, tenantId);
    }

    return this.prisma.menuItem.update({
      where: { id },
      data: dto,
      include: MENU_ITEM_INCLUDE,
    });
  }

  async remove(id: string, tenantId: string) {
    await this.findOne(id, tenantId);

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
      include: MENU_ITEM_INCLUDE,
    });
  }
}
