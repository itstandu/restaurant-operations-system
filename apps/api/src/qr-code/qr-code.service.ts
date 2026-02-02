import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';

import { PrismaService } from '../prisma';

import { GenerateQRCodeDto } from './dto';

@Injectable()
export class QRCodeService {
  constructor(private readonly prisma: PrismaService) {}

  async generateForTable(
    tableId: string,
    tenantId: string,
    dto?: GenerateQRCodeDto,
  ) {
    // Verify table exists and belongs to tenant
    const table = await this.prisma.table.findFirst({
      where: {
        id: tableId,
        tenantId,
        deletedAt: null,
      },
    });

    if (!table) {
      throw new NotFoundException(`Table with id '${tableId}' not found`);
    }

    // Check if QR code already exists
    const existing = await this.prisma.qRCode.findUnique({
      where: { tableId },
    });

    if (existing) {
      throw new BadRequestException(
        `QR code already exists for table '${table.number}'. Use regenerate endpoint to create a new one.`,
      );
    }

    const code = uuidv4();

    return this.prisma.qRCode.create({
      data: {
        code,
        tableId,
        tenantId,
        expiresAt: dto?.expiresAt,
      },
      include: {
        table: true,
      },
    });
  }

  async getByTable(tableId: string, tenantId: string) {
    // Verify table exists and belongs to tenant
    const table = await this.prisma.table.findFirst({
      where: {
        id: tableId,
        tenantId,
        deletedAt: null,
      },
    });

    if (!table) {
      throw new NotFoundException(`Table with id '${tableId}' not found`);
    }

    const qrCode = await this.prisma.qRCode.findUnique({
      where: { tableId },
      include: {
        table: true,
      },
    });

    if (!qrCode) {
      throw new NotFoundException(
        `QR code not found for table '${table.number}'`,
      );
    }

    return qrCode;
  }

  async regenerateForTable(
    tableId: string,
    tenantId: string,
    dto?: GenerateQRCodeDto,
  ) {
    // Verify table exists and belongs to tenant
    const table = await this.prisma.table.findFirst({
      where: {
        id: tableId,
        tenantId,
        deletedAt: null,
      },
    });

    if (!table) {
      throw new NotFoundException(`Table with id '${tableId}' not found`);
    }

    const code = uuidv4();

    // Delete existing QR code if exists, then create new one
    await this.prisma.qRCode.deleteMany({
      where: { tableId },
    });

    return this.prisma.qRCode.create({
      data: {
        code,
        tableId,
        tenantId,
        expiresAt: dto?.expiresAt,
      },
      include: {
        table: true,
      },
    });
  }

  async resolveCode(code: string) {
    const qrCode = await this.prisma.qRCode.findUnique({
      where: { code },
      include: {
        table: {
          include: {
            tenant: {
              select: {
                id: true,
                name: true,
                slug: true,
                isActive: true,
              },
            },
          },
        },
      },
    });

    if (!qrCode) {
      throw new NotFoundException(`QR code '${code}' not found`);
    }

    // Check if expired
    if (qrCode.expiresAt && qrCode.expiresAt < new Date()) {
      throw new BadRequestException('QR code has expired');
    }

    // Check if table is active
    if (!qrCode.table.isActive || qrCode.table.deletedAt) {
      throw new BadRequestException('Table is not available');
    }

    // Check if tenant is active
    if (!qrCode.table.tenant.isActive) {
      throw new BadRequestException('Tenant is not active');
    }

    return qrCode;
  }
}
