import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';
import { v4 as uuidv4 } from 'uuid';

import { MESSAGE_KEYS } from '../common/constants/message-keys';
import {
  AppBadRequestException,
  AppNotFoundException,
} from '../common/exceptions/app.exception';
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
      throw new AppNotFoundException(MESSAGE_KEYS.TABLE_NOT_FOUND, {
        tableId,
      });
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
      throw new AppBadRequestException(MESSAGE_KEYS.QR_CODE_ALREADY_EXISTS, {
        tableNumber: table.number,
      });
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
      throw new AppNotFoundException(MESSAGE_KEYS.QR_CODE_NOT_FOUND, {
        tableNumber: table.number,
      });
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
      throw new AppNotFoundException(MESSAGE_KEYS.QR_CODE_NOT_FOUND, { code });
    }

    if (qrCode.expiresAt && dayjs(qrCode.expiresAt).isBefore(dayjs())) {
      throw new AppBadRequestException(MESSAGE_KEYS.QR_CODE_EXPIRED);
    }

    if (!qrCode.table.isActive || qrCode.table.deletedAt) {
      throw new AppBadRequestException(MESSAGE_KEYS.TABLE_NOT_AVAILABLE);
    }

    if (!qrCode.table.tenant.isActive) {
      throw new AppBadRequestException(MESSAGE_KEYS.TENANT_INVALID);
    }

    return qrCode;
  }
}
