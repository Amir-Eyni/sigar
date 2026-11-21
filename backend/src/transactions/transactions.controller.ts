import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('transactions')
export class TransactionsController {
  constructor(private transactionsService: TransactionsService) {}

  @Roles('ADMIN', 'CASHIER', 'WAREHOUSE')
  @Get()
  async findAll(
    @Request() req: any,
    @Query('brandId') brandId?: string,
    @Query('invoiceId') invoiceId?: string,
  ) {
    return this.transactionsService.findAll(req.user.tenantId, { brandId, invoiceId });
  }

  @Roles('ADMIN', 'WAREHOUSE')
  @Post('buy')
  async createBuy(
    @Request() req: any,
    @Body()
    body: {
      brandId: string;
      qty: number;
      unitPrice: number;
      jalaliDate: string;
      time?: string;
      note?: string;
    },
  ) {
    return this.transactionsService.createBuy(req.user.tenantId, body);
  }

  @Roles('ADMIN', 'CASHIER')
  @Post('sale')
  async createSale(
    @Request() req: any,
    @Body()
    body: {
      brandId: string;
      type: 'box_sale' | 'pack_sale';
      qty: number;
      unitPrice: number;
      jalaliDate: string;
      time?: string;
      note?: string;
      invoiceId?: string;
    },
  ) {
    return this.transactionsService.createSale(req.user.tenantId, body);
  }

  @Roles('ADMIN')
  @Delete(':id')
  async delete(@Param('id') id: string, @Request() req: any) {
    return this.transactionsService.delete(id, req.user.tenantId);
  }
}
