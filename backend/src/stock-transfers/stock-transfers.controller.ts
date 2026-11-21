import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { StockTransfersService, CreateStockTransferDto } from './stock-transfers.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('stock-transfers')
export class StockTransfersController {
  constructor(private stockTransfersService: StockTransfersService) {}

  @Roles('ADMIN', 'WAREHOUSE')
  @Get()
  async findAll(@Request() req: any) {
    return this.stockTransfersService.findAll(req.user.tenantId);
  }

  @Roles('ADMIN', 'WAREHOUSE')
  @Post()
  async create(@Body() body: CreateStockTransferDto, @Request() req: any) {
    return this.stockTransfersService.create(body, req.user.tenantId, req.user.id);
  }
}
