import { Controller, Get, Patch, Post, Body, UseGuards, Request } from '@nestjs/common';
import { TelegramService } from './telegram.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('telegram')
export class TelegramController {
  constructor(private telegramService: TelegramService) {}

  @Roles('ADMIN')
  @Get('settings')
  async getSettings(@Request() req: any) {
    return this.telegramService.getSettings(req.user.tenantId);
  }

  @Roles('ADMIN')
  @Patch('settings')
  async updateSettings(@Body() body: any, @Request() req: any) {
    return this.telegramService.updateSettings(req.user.tenantId, body);
  }

  @Roles('ADMIN')
  @Get('preview-daily-report')
  async previewDailyReport(@Request() req: any) {
    return this.telegramService.generateDailyReportPayload(req.user.tenantId);
  }

  @Roles('ADMIN')
  @Post('send-report')
  async sendReport(@Request() req: any) {
    return this.telegramService.sendDailyReport(req.user.tenantId);
  }
}
