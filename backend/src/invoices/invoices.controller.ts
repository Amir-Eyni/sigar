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
import { InvoicesService, CheckoutDto } from './invoices.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('invoices')
export class InvoicesController {
  constructor(private invoicesService: InvoicesService) {}

  @Roles('ADMIN', 'CASHIER', 'WAREHOUSE')
  @Get()
  async findAll(
    @Request() req: any,
    @Query('customerId') customerId?: string,
    @Query('paymentStatus') paymentStatus?: string,
  ) {
    return this.invoicesService.findAll(req.user.tenantId, { customerId, paymentStatus });
  }

  @Roles('ADMIN', 'CASHIER', 'WAREHOUSE')
  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req: any) {
    return this.invoicesService.findOne(id, req.user.tenantId);
  }

  @Roles('ADMIN', 'CASHIER')
  @Post('checkout')
  async checkout(@Body() body: CheckoutDto, @Request() req: any) {
    return this.invoicesService.checkout(body, req.user.tenantId);
  }

  @Roles('ADMIN')
  @Delete(':id')
  async delete(@Param('id') id: string, @Request() req: any) {
    return this.invoicesService.delete(id, req.user.tenantId);
  }
}
