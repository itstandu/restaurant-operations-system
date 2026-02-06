import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantId } from '../auth/decorators/tenant-id.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';

import { CreateTableDto, UpdateTableDto } from './dto';
import { TableService } from './table.service';

@ApiTags('Tables')
@ApiBearerAuth()
@Controller('tables')
@UseGuards(JwtAuthGuard, TenantGuard)
export class TableController {
  constructor(private readonly tableService: TableService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create table' })
  create(@TenantId() tenantId: string, @Body() dto: CreateTableDto) {
    return this.tableService.create({ ...dto, tenantId });
  }

  @Get()
  @ApiOperation({ summary: 'Get all tables' })
  findAll(@TenantId() tenantId: string) {
    return this.tableService.findAll(tenantId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get table by ID' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
  ) {
    return this.tableService.findOne(id, tenantId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update table' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
    @Body() dto: UpdateTableDto,
  ) {
    return this.tableService.update(id, tenantId, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete table' })
  remove(@Param('id', ParseUUIDPipe) id: string, @TenantId() tenantId: string) {
    return this.tableService.remove(id, tenantId);
  }
}
