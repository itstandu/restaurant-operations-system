import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';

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
    if (!dto.name || Object.keys(dto.name).length === 0) {
      throw new AppBadRequestException(MESSAGE_KEYS.REQUIRED_FIELD, {
        field: 'name',
      });
    }
    await this.validateCategory(dto.categoryId, dto.tenantId);

    return this.prisma.menuItem.create({
      data: {
        name: dto.name as object,
        description: (dto.description ?? undefined) as object | undefined,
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
      ...(query?.categoryId && { categoryId: query.categoryId }),
      ...(query?.isAvailable !== undefined && {
        isAvailable: query.isAvailable,
      }),
    };

    let menuItems = await this.prisma.menuItem.findMany({
      where: whereClause,
      include: MENU_ITEM_INCLUDE,
      orderBy: [{ category: { displayOrder: 'asc' } }, { createdAt: 'desc' }],
    });

    if (search) {
      const lower = search.toLowerCase();
      menuItems = menuItems.filter((m) => {
        const n = m.name as Record<string, string>;
        const d = m.description as Record<string, string> | null;
        const nameMatch = Object.values(n || {}).some((v) =>
          String(v).toLowerCase().includes(lower),
        );
        const descMatch =
          d &&
          Object.values(d).some((v) => String(v).toLowerCase().includes(lower));
        return nameMatch || descMatch;
      });
    }

    const total = menuItems.length;
    const data = menuItems.slice(skip, skip + limit);

    return {
      data,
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

    const data: Parameters<typeof this.prisma.menuItem.update>[0]['data'] = {};
    if (dto.name !== undefined) data.name = dto.name as object;
    if (dto.description !== undefined) {
      data.description = dto.description as object | null;
    }
    if (dto.categoryId !== undefined) data.categoryId = dto.categoryId;
    if (dto.price !== undefined) data.price = dto.price;
    if (dto.imageUrl !== undefined) data.imageUrl = dto.imageUrl;
    if (dto.isAvailable !== undefined) data.isAvailable = dto.isAvailable;

    return this.prisma.menuItem.update({
      where: { id },
      data,
      include: MENU_ITEM_INCLUDE,
    });
  }

  async remove(id: string, tenantId: string) {
    await this.findOne(id, tenantId);

    return this.prisma.menuItem.update({
      where: { id },
      data: { deletedAt: dayjs().toDate() },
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
