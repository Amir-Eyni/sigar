import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { WarehousesService } from './warehouses.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('warehouses')
export class WarehousesController {
  constructor(private warehousesService: WarehousesService) {}

  @Roles('ADMIN', 'CASHIER', 'WAREHOUSE')
  @Get()
  async findAll(@Request() req: any) {
    return this.warehousesService.findAll(req.user.tenantId);
  }

  @Roles('ADMIN', 'CASHIER', 'WAREHOUSE')
  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req: any) {
    return this.warehousesService.findOne(id, req.user.tenantId);
  }

  @Roles('ADMIN', 'WAREHOUSE')
  @Post()
  async create(
    @Body() body: { name: string; code: string; location?: string; isDefault?: boolean },
    @Request() req: any,
  ) {
    return this.warehousesService.create(body, req.user.tenantId);
  }

  @Roles('ADMIN', 'WAREHOUSE')
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() body: { name?: string; code?: string; location?: string; isDefault?: boolean; isActive?: boolean },
    @Request() req: any,
  ) {
    return this.warehousesService.update(id, body, req.user.tenantId);
  }

  @Roles('ADMIN')
  @Delete(':id')
  async delete(@Param('id') id: string, @Request() req: any) {
    return this.warehousesService.delete(id, req.user.tenantId);
  }
}
