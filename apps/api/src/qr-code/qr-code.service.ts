import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';

import { PrismaService } from '../prisma';

import { GenerateQRCodeDto } from './dto';

const QR_CODE_INCLUDE = {
  table: true,
};

const QR_CODE_RESOLVE_INCLUDE = {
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
};

@Injectable()
export class QRCodeService {
  constructor(private readonly prisma: PrismaService) {}

  private async verifyTable(tableId: string, tenantId: string) {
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

    return table;
  }

  async generateForTable(
    tableId: string,
    tenantId: string,
    dto?: GenerateQRCodeDto,
  ) {
    const table = await this.verifyTable(tableId, tenantId);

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
      include: QR_CODE_INCLUDE,
    });
  }

  async getByTable(tableId: string, tenantId: string) {
    const table = await this.verifyTable(tableId, tenantId);

    const qrCode = await this.prisma.qRCode.findUnique({
      where: { tableId },
      include: QR_CODE_INCLUDE,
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
    await this.verifyTable(tableId, tenantId);

    const code = uuidv4();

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
      include: QR_CODE_INCLUDE,
    });
  }

  async resolveCode(code: string) {
    const qrCode = await this.prisma.qRCode.findUnique({
      where: { code },
      include: QR_CODE_RESOLVE_INCLUDE,
    });

    if (!qrCode) {
      throw new NotFoundException(`QR code '${code}' not found`);
    }

    if (qrCode.expiresAt && qrCode.expiresAt < new Date()) {
      throw new BadRequestException('QR code has expired');
    }

    if (!qrCode.table.isActive || qrCode.table.deletedAt) {
      throw new BadRequestException('Table is not available');
    }

    if (!qrCode.table.tenant.isActive) {
      throw new BadRequestException('Tenant is not active');
    }

    return qrCode;
  }
}
