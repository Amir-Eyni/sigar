import { Controller, Get, Query, UseGuards, Request } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Roles('ADMIN', 'CASHIER', 'WAREHOUSE')
  @Get('summary')
  async getSummary(@Request() req: any) {
    return this.analyticsService.getSummary(req.user.tenantId);
  }

  @Roles('ADMIN', 'CASHIER', 'WAREHOUSE')
  @Get('ranking')
  async getProfitRanking(@Request() req: any) {
    return this.analyticsService.getProfitRanking(req.user.tenantId);
  }

  @Roles('ADMIN', 'CASHIER', 'WAREHOUSE')
  @Get('low-stock')
  async getLowStockAlerts(@Request() req: any) {
    return this.analyticsService.getLowStockAlerts(req.user.tenantId);
  }

  @Roles('ADMIN')
  @Get('bi-overview')
  async getBiOverview(@Request() req: any, @Query('days') days?: string) {
    return this.analyticsService.getBiOverview(req.user.tenantId, Number(days) || 30);
  }
}
