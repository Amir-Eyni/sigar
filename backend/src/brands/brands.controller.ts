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
import { BrandsService } from './brands.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('brands')
export class BrandsController {
  constructor(private brandsService: BrandsService) {}

  @Roles('ADMIN', 'CASHIER', 'WAREHOUSE')
  @Get()
  async findAll(@Request() req: any) {
    return this.brandsService.findAll(req.user.tenantId);
  }

  @Roles('ADMIN', 'CASHIER', 'WAREHOUSE')
  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req: any) {
    return this.brandsService.findOne(id, req.user.tenantId);
  }

  @Roles('ADMIN', 'WAREHOUSE')
  @Post()
  async create(@Body() body: any, @Request() req: any) {
    return this.brandsService.create(body, req.user.tenantId);
  }

  @Roles('ADMIN', 'WAREHOUSE')
  @Patch('bulk-prices')
  async bulkUpdatePrices(@Body() body: { updates: any[] }, @Request() req: any) {
    return this.brandsService.bulkUpdatePrices(body.updates, req.user.tenantId);
  }

  @Roles('ADMIN', 'WAREHOUSE')
  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    return this.brandsService.update(id, body, req.user.tenantId);
  }

  @Roles('ADMIN')
  @Post('reset-sample')
  async resetSample(@Request() req: any) {
    return this.brandsService.resetSample(req.user.tenantId);
  }

  @Roles('ADMIN')
  @Delete(':id')
  async delete(@Param('id') id: string, @Request() req: any) {
    return this.brandsService.delete(id, req.user.tenantId);
  }
}
