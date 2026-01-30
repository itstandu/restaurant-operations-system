import { Controller, Get, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth';

import { PermissionService } from './permission.service';

@Controller('permissions')
@UseGuards(JwtAuthGuard)
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  @Get()
  findAll() {
    return this.permissionService.findAll();
  }
}
