import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';

import { MESSAGE_KEYS } from '../common/constants/message-keys';
import {
  AppBadRequestException,
  AppConflictException,
  AppNotFoundException,
} from '../common/exceptions/app.exception';
import { PrismaService } from '../prisma';

import {
  CreateCategoryDto,
  ReorderCategoriesDto,
  UpdateCategoryDto,
} from './dto';

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  private pickNameForUniqueness(name: Record<string, string>): string {
    return name['vi'] ?? name['en'] ?? Object.values(name)[0] ?? '';
  }

  private async validateCategoryNameUnique(
    name: Record<string, string>,
    tenantId: string,
    excludeId?: string,
  ) {
    const key = this.pickNameForUniqueness(name);
    if (!key) return;
    const all = await this.prisma.category.findMany({
      where: {
        tenantId,
        deletedAt: null,
        ...(excludeId && { id: { not: excludeId } }),
      },
      select: { id: true, name: true },
    });
    const duplicate = all.some((c) => {
      const n = c.name as Record<string, string>;
      return this.pickNameForUniqueness(n) === key;
    });
    if (duplicate) {
      throw new AppConflictException(
        MESSAGE_KEYS.CATEGORY_NAME_ALREADY_EXISTS,
        { name: key },
      );
    }
  }

  async create(dto: CreateCategoryDto) {
    if (!dto.tenantId) {
      throw new AppBadRequestException(MESSAGE_KEYS.TENANT_REQUIRED);
    }
    if (!dto.name || Object.keys(dto.name).length === 0) {
      throw new AppBadRequestException(MESSAGE_KEYS.REQUIRED_FIELD, {
        field: 'name',
      });
    }
    await this.validateCategoryNameUnique(dto.name, dto.tenantId);

    return this.prisma.category.create({
      data: {
        name: dto.name as object,
        displayOrder: dto.displayOrder ?? 0,
        tenantId: dto.tenantId,
      },
    });
  }

  async findAll(tenantId: string) {
    return this.prisma.category.findMany({
      where: {
        tenantId,
        deletedAt: null,
      },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async findOne(id: string, tenantId: string) {
    const category = await this.prisma.category.findFirst({
      where: {
        id,
        tenantId,
        deletedAt: null,
      },
    });

    if (!category) {
      throw new AppNotFoundException(MESSAGE_KEYS.CATEGORY_NOT_FOUND, { id });
    }

    return category;
  }

  async update(id: string, tenantId: string, dto: UpdateCategoryDto) {
    await this.findOne(id, tenantId);

    if (dto.name && Object.keys(dto.name).length > 0) {
      await this.validateCategoryNameUnique(dto.name, tenantId, id);
    }

    const data: Parameters<typeof this.prisma.category.update>[0]['data'] = {};
    if (dto.name !== undefined) data.name = dto.name as object;
    if (dto.displayOrder !== undefined) data.displayOrder = dto.displayOrder;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    return this.prisma.category.update({
      where: { id },
      data,
    });
  }

  async remove(id: string, tenantId: string) {
    await this.findOne(id, tenantId);

    const menuItemCount = await this.prisma.menuItem.count({
      where: {
        categoryId: id,
        deletedAt: null,
      },
    });

    if (menuItemCount > 0) {
      throw new AppBadRequestException(MESSAGE_KEYS.CATEGORY_HAS_MENU_ITEMS, {
        count: menuItemCount,
      });
    }

    return this.prisma.category.update({
      where: { id },
      data: { deletedAt: dayjs().toDate() },
    });
  }

  async reorder(tenantId: string, dto: ReorderCategoriesDto) {
    const categoryIds = dto.categories.map((c) => c.id);
    const categories = await this.prisma.category.findMany({
      where: {
        id: { in: categoryIds },
        tenantId,
        deletedAt: null,
      },
      select: { id: true },
    });

    const foundIds = new Set(categories.map((c) => c.id));
    const invalidIds = categoryIds.filter((id) => !foundIds.has(id));

    if (invalidIds.length > 0) {
      throw new AppBadRequestException(MESSAGE_KEYS.CATEGORY_INVALID_ORDER, {
        invalidIds,
      });
    }

    await this.prisma.$transaction(
      dto.categories.map((item) =>
        this.prisma.category.update({
          where: { id: item.id },
          data: { displayOrder: item.displayOrder },
        }),
      ),
    );

    return this.findAll(tenantId);
  }
}
