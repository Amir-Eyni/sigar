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
import { CustomersService } from './customers.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('customers')
export class CustomersController {
  constructor(private customersService: CustomersService) {}

  @Roles('ADMIN', 'CASHIER', 'WAREHOUSE')
  @Get()
  async findAll(@Request() req: any) {
    return this.customersService.findAll(req.user.tenantId);
  }

  @Roles('ADMIN', 'CASHIER', 'WAREHOUSE')
  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req: any) {
    return this.customersService.findOne(id, req.user.tenantId);
  }

  @Roles('ADMIN', 'CASHIER')
  @Post()
  async create(@Body() body: any, @Request() req: any) {
    return this.customersService.create(body, req.user.tenantId);
  }

  @Roles('ADMIN', 'CASHIER')
  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    return this.customersService.update(id, body, req.user.tenantId);
  }

  @Roles('ADMIN')
  @Delete(':id')
  async delete(@Param('id') id: string, @Request() req: any) {
    return this.customersService.delete(id, req.user.tenantId);
  }

  @Roles('ADMIN', 'CASHIER')
  @Post(':id/payments')
  async addPayment(
    @Param('id') id: string,
    @Body() body: { amount: number; jalaliDate: string; time?: string; note?: string },
    @Request() req: any,
  ) {
    return this.customersService.addPayment(id, body, req.user.tenantId);
  }

  @Roles('ADMIN')
  @Delete(':id/payments/:paymentId')
  async deletePayment(
    @Param('id') id: string,
    @Param('paymentId') paymentId: string,
    @Request() req: any,
  ) {
    return this.customersService.deletePayment(id, paymentId, req.user.tenantId);
  }
}
