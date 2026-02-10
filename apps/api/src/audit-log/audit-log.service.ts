import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';

import { type PaginatedResult } from '../common/types/pagination.types';
import type { AuditLog, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma';

import { type AuditLogQueryDto } from './dto';

export interface CreateAuditLogInput {
  tenantId: string;
  userId?: string;
  action: string;
  resource: string;
  resourceId?: string;
  oldData?: Record<string, unknown>;
  newData?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuditLogService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateAuditLogInput): Promise<AuditLog> {
    return this.prisma.auditLog.create({
      data: {
        tenantId: input.tenantId,
        userId: input.userId,
        action: input.action,
        resource: input.resource,
        resourceId: input.resourceId,
        oldData: (input.oldData as Prisma.InputJsonValue) ?? undefined,
        newData: (input.newData as Prisma.InputJsonValue) ?? undefined,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      },
    });
  }

  async findAll(
    tenantId: string,
    query: AuditLogQueryDto,
  ): Promise<PaginatedResult<AuditLog>> {
    const page = query?.page ?? 1;
    const limit = query?.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { tenantId };

    if (query.action) {
      where['action'] = query.action;
    }

    if (query.resource) {
      where['resource'] = query.resource;
    }

    if (query.userId) {
      where['userId'] = query.userId;
    }

    if (query.startDate || query.endDate) {
      const createdAt: Record<string, Date> = {};
      if (query.startDate) createdAt['gte'] = dayjs(query.startDate).toDate();
      if (query.endDate) createdAt['lte'] = dayjs(query.endDate).toDate();
      where['createdAt'] = createdAt;
    }

    if (query.search) {
      where['OR'] = [
        { resource: { contains: query.search, mode: 'insensitive' } },
        { action: { contains: query.search, mode: 'insensitive' } },
        { resourceId: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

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

  async getDistinctActions(tenantId: string): Promise<string[]> {
    const results = await this.prisma.auditLog.findMany({
      where: { tenantId },
      distinct: ['action'],
      select: { action: true },
      orderBy: { action: 'asc' },
    });
    return results.map((r) => r.action);
  }

  async getDistinctResources(tenantId: string): Promise<string[]> {
    const results = await this.prisma.auditLog.findMany({
      where: { tenantId },
      distinct: ['resource'],
      select: { resource: true },
      orderBy: { resource: 'asc' },
    });
    return results.map((r) => r.resource);
  }

  async findAllForExport(
    tenantId: string,
    query: Omit<AuditLogQueryDto, 'page' | 'limit'>,
  ): Promise<AuditLog[]> {
    const where: Record<string, unknown> = { tenantId };

    if (query.action) {
      where['action'] = query.action;
    }

    if (query.resource) {
      where['resource'] = query.resource;
    }

    if (query.userId) {
      where['userId'] = query.userId;
    }

    if (query.startDate || query.endDate) {
      const createdAt: Record<string, Date> = {};
      if (query.startDate) createdAt['gte'] = dayjs(query.startDate).toDate();
      if (query.endDate) createdAt['lte'] = dayjs(query.endDate).toDate();
      where['createdAt'] = createdAt;
    }

    if (query.search) {
      where['OR'] = [
        { resource: { contains: query.search, mode: 'insensitive' } },
        { action: { contains: query.search, mode: 'insensitive' } },
        { resourceId: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 10000,
    });
  }
}
