import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { DiscountType, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

import {
  ApplyPromotionDto,
  CreatePromotionDto,
  PromotionResultDto,
  UpdatePromotionDto,
} from './dto';

@Injectable()
export class PromotionService {
  private readonly logger = new Logger(PromotionService.name);

  constructor(private prisma: PrismaService) {}

  async create(tenantId: string, dto: CreatePromotionDto) {
    // Check if code already exists for this tenant
    const existing = await this.prisma.promotion.findUnique({
      where: {
        tenantId_code: {
          tenantId,
          code: dto.code,
        },
      },
    });

    if (existing) {
      throw new BadRequestException(
        `Promotion code "${dto.code}" already exists`,
      );
    }

    // Validate date range
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    if (endDate <= startDate) {
      throw new BadRequestException('End date must be after start date');
    }

    return this.prisma.promotion.create({
      data: {
        tenantId,
        code: dto.code,
        name: dto.name as any,
        description: dto.description as any,
        discountType: dto.discountType,
        discountValue: new Prisma.Decimal(dto.discountValue),
        minOrderAmount: dto.minOrderAmount
          ? new Prisma.Decimal(dto.minOrderAmount)
          : null,
        maxDiscountAmount: dto.maxDiscountAmount
          ? new Prisma.Decimal(dto.maxDiscountAmount)
          : null,
        applicableItems: dto.applicableItems || [],
        startDate,
        endDate,
        usageLimit: dto.usageLimit,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async findAll(
    tenantId: string,
    filters?: {
      isActive?: boolean;
      search?: string;
    },
  ) {
    const where: Prisma.PromotionWhereInput = {
      tenantId,
      deletedAt: null,
    };

    if (filters?.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    if (filters?.search) {
      where.OR = [{ code: { contains: filters.search, mode: 'insensitive' } }];
    }

    return this.prisma.promotion.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(tenantId: string, id: string) {
    const promotion = await this.prisma.promotion.findFirst({
      where: { id, tenantId, deletedAt: null },
    });

    if (!promotion) {
      throw new NotFoundException('Promotion not found');
    }

    return promotion;
  }

  async findByCode(tenantId: string, code: string) {
    const promotion = await this.prisma.promotion.findUnique({
      where: {
        tenantId_code: { tenantId, code },
        deletedAt: null,
      },
    });

    if (!promotion) {
      throw new NotFoundException(`Promotion code "${code}" not found`);
    }

    return promotion;
  }

  async update(tenantId: string, id: string, dto: UpdatePromotionDto) {
    await this.findOne(tenantId, id);

    // If code is being changed, check uniqueness
    if (dto.code) {
      const existing = await this.prisma.promotion.findFirst({
        where: {
          tenantId,
          code: dto.code,
          id: { not: id },
          deletedAt: null,
        },
      });

      if (existing) {
        throw new BadRequestException(
          `Promotion code "${dto.code}" already exists`,
        );
      }
    }

    // Validate date range if provided
    if (dto.startDate || dto.endDate) {
      const promotion = await this.findOne(tenantId, id);
      const startDate = dto.startDate
        ? new Date(dto.startDate)
        : promotion.startDate;
      const endDate = dto.endDate ? new Date(dto.endDate) : promotion.endDate;

      if (endDate <= startDate) {
        throw new BadRequestException('End date must be after start date');
      }
    }

    const updateData: Prisma.PromotionUpdateInput = {};

    if (dto.code) updateData.code = dto.code;
    if (dto.name) updateData.name = dto.name as any;
    if (dto.description !== undefined) {
      updateData.description = dto.description as any;
    }
    if (dto.discountType) updateData.discountType = dto.discountType;
    if (dto.discountValue !== undefined) {
      updateData.discountValue = new Prisma.Decimal(dto.discountValue);
    }
    if (dto.minOrderAmount !== undefined) {
      updateData.minOrderAmount = dto.minOrderAmount
        ? new Prisma.Decimal(dto.minOrderAmount)
        : null;
    }
    if (dto.maxDiscountAmount !== undefined) {
      updateData.maxDiscountAmount = dto.maxDiscountAmount
        ? new Prisma.Decimal(dto.maxDiscountAmount)
        : null;
    }
    if (dto.applicableItems !== undefined) {
      updateData.applicableItems = dto.applicableItems;
    }
    if (dto.startDate) updateData.startDate = new Date(dto.startDate);
    if (dto.endDate) updateData.endDate = new Date(dto.endDate);
    if (dto.usageLimit !== undefined) updateData.usageLimit = dto.usageLimit;
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;

    return this.prisma.promotion.update({
      where: { id },
      data: updateData,
    });
  }

  async delete(tenantId: string, id: string) {
    await this.findOne(tenantId, id);

    return this.prisma.promotion.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async applyPromotion(
    tenantId: string,
    dto: ApplyPromotionDto,
  ): Promise<PromotionResultDto> {
    try {
      const promotion = await this.findByCode(tenantId, dto.code);

      // Validate promotion
      const now = new Date();

      if (!promotion.isActive) {
        return {
          valid: false,
          discountAmount: 0,
          message: 'Promotion is not active',
        };
      }

      if (now < promotion.startDate) {
        return {
          valid: false,
          discountAmount: 0,
          message: 'Promotion has not started yet',
        };
      }

      if (now > promotion.endDate) {
        return {
          valid: false,
          discountAmount: 0,
          message: 'Promotion has expired',
        };
      }

      if (
        promotion.usageLimit !== null &&
        promotion.usageCount >= promotion.usageLimit
      ) {
        return {
          valid: false,
          discountAmount: 0,
          message: 'Promotion usage limit reached',
        };
      }

      // Check minimum order amount
      if (
        promotion.minOrderAmount !== null &&
        dto.subtotal < promotion.minOrderAmount.toNumber()
      ) {
        return {
          valid: false,
          discountAmount: 0,
          message: `Minimum order amount is ${promotion.minOrderAmount}`,
        };
      }

      // Calculate discount
      let discountAmount = 0;

      switch (promotion.discountType) {
        case DiscountType.PERCENTAGE:
          discountAmount =
            (dto.subtotal * promotion.discountValue.toNumber()) / 100;
          // Apply max discount cap if set
          if (
            promotion.maxDiscountAmount !== null &&
            discountAmount > promotion.maxDiscountAmount.toNumber()
          ) {
            discountAmount = promotion.maxDiscountAmount.toNumber();
          }
          break;

        case DiscountType.FIXED:
          discountAmount = Math.min(
            promotion.discountValue.toNumber(),
            dto.subtotal,
          );
          break;

        case DiscountType.BOGO:
          // Buy One Get One logic
          // Find applicable items
          if (promotion.applicableItems.length > 0) {
            const applicableOrderItems = dto.items.filter((item) =>
              promotion.applicableItems.includes(item.menuItemId),
            );

            // For each pair of applicable items, give one free (cheapest in pair)
            for (const item of applicableOrderItems) {
              if (item.quantity >= 2) {
                const pairs = Math.floor(item.quantity / 2);
                discountAmount += pairs * item.unitPrice;
              }
            }
          }
          break;

        default:
          throw new BadRequestException('Invalid discount type');
      }

      // Ensure discount doesn't exceed subtotal
      discountAmount = Math.min(discountAmount, dto.subtotal);

      return {
        valid: true,
        discountAmount: Math.round(discountAmount * 100) / 100, // Round to 2 decimals
        promotion: {
          id: promotion.id,
          code: promotion.code,
          name: promotion.name,
          discountType: promotion.discountType,
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        return {
          valid: false,
          discountAmount: 0,
          message: error.message,
        };
      }
      throw error;
    }
  }

  async incrementUsage(tenantId: string, code: string) {
    const promotion = await this.findByCode(tenantId, code);

    return this.prisma.promotion.update({
      where: { id: promotion.id },
      data: {
        usageCount: { increment: 1 },
      },
    });
  }
}
