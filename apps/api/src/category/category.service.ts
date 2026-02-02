import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma';

import {
  CreateCategoryDto,
  ReorderCategoriesDto,
  UpdateCategoryDto,
} from './dto';

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCategoryDto) {
    if (!dto.tenantId) {
      throw new BadRequestException('Tenant ID is required');
    }

    const existing = await this.prisma.category.findFirst({
      where: {
        tenantId: dto.tenantId,
        name: dto.name,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException(
        `Category with name '${dto.name}' already exists in this tenant`,
      );
    }

    return this.prisma.category.create({
      data: {
        name: dto.name,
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
      throw new NotFoundException(`Category with id '${id}' not found`);
    }

    return category;
  }

  async update(id: string, tenantId: string, dto: UpdateCategoryDto) {
    await this.findOne(id, tenantId);

    // Check for name conflict if name is being updated
    if (dto.name) {
      const existing = await this.prisma.category.findFirst({
        where: {
          tenantId,
          name: dto.name,
          id: { not: id },
          deletedAt: null,
        },
      });

      if (existing) {
        throw new ConflictException(
          `Category with name '${dto.name}' already exists in this tenant`,
        );
      }
    }

    return this.prisma.category.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string, tenantId: string) {
    await this.findOne(id, tenantId);

    // Check if category has menu items
    const menuItemCount = await this.prisma.menuItem.count({
      where: {
        categoryId: id,
        deletedAt: null,
      },
    });

    if (menuItemCount > 0) {
      throw new BadRequestException(
        `Cannot delete category with ${menuItemCount} menu item(s). Please remove or reassign menu items first.`,
      );
    }

    // Soft delete
    return this.prisma.category.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async reorder(tenantId: string, dto: ReorderCategoriesDto) {
    // Verify all categories belong to tenant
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
      throw new BadRequestException(
        `Invalid category IDs: ${invalidIds.join(', ')}. Categories must belong to the current tenant.`,
      );
    }

    // Update display orders in a transaction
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
