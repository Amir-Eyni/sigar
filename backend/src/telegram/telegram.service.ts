import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);

  constructor(private prisma: PrismaService) {}

  async getSettings(tenantId: string) {
    const setting = await this.prisma.botSetting.findUnique({
      where: { tenantId },
    });
    if (!setting) {
      return {
        botToken: '',
        botTokenMasked: '',
        adminChatId: '',
        enableDailyReport: true,
        enableLowStockAlert: true,
        enableCreditAlert: true,
        dailyReportHour: 23,
      };
    }

    const token = setting.botToken || '';
    const masked =
      token.length > 8
        ? `${token.slice(0, 4)}••••••••${token.slice(-4)}`
        : token ? '••••••••' : '';

    return {
      botTokenMasked: masked,
      hasToken: Boolean(token),
      adminChatId: setting.adminChatId || '',
      enableDailyReport: setting.enableDailyReport,
      enableLowStockAlert: setting.enableLowStockAlert,
      enableCreditAlert: setting.enableCreditAlert,
      dailyReportHour: setting.dailyReportHour,
    };
  }

  async updateSettings(
    tenantId: string,
    data: {
      botToken?: string;
      adminChatId?: string;
      enableDailyReport?: boolean;
      enableLowStockAlert?: boolean;
      enableCreditAlert?: boolean;
      dailyReportHour?: number;
    },
  ) {
    return this.prisma.botSetting.upsert({
      where: { tenantId },
      update: {
        ...(data.botToken !== undefined && { botToken: data.botToken.trim() || null }),
        ...(data.adminChatId !== undefined && { adminChatId: data.adminChatId.trim() || null }),
        ...(data.enableDailyReport !== undefined && { enableDailyReport: data.enableDailyReport }),
        ...(data.enableLowStockAlert !== undefined && { enableLowStockAlert: data.enableLowStockAlert }),
        ...(data.enableCreditAlert !== undefined && { enableCreditAlert: data.enableCreditAlert }),
        ...(data.dailyReportHour !== undefined && { dailyReportHour: Number(data.dailyReportHour) }),
      },
      create: {
        tenantId,
        botToken: data.botToken?.trim() || null,
        adminChatId: data.adminChatId?.trim() || null,
        enableDailyReport: data.enableDailyReport ?? true,
        enableLowStockAlert: data.enableLowStockAlert ?? true,
        enableCreditAlert: data.enableCreditAlert ?? true,
        dailyReportHour: data.dailyReportHour ?? 23,
      },
    });
  }

  async generateDailyReportPayload(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    const shopName = tenant?.name || 'فروشگاه سیگار و دخانیات مرکزی';

    const jalaliToday = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .format(new Date())
      .replace(/\//g, '/');

    const currentTime = new Date().toLocaleTimeString('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const [todayTxs, allBatches, invoices, payments, brands] = await Promise.all([
      this.prisma.transaction.findMany({
        where: {
          tenantId,
          jalaliDate: jalaliToday,
          type: { in: ['box_sale', 'pack_sale'] },
        },
        include: { brand: true },
      }),
      this.prisma.purchaseBatch.findMany({
        where: { tenantId, remainingPackets: { gt: 0 } },
      }),
      this.prisma.invoice.findMany({
        where: { tenantId },
      }),
      this.prisma.customerPayment.findMany({
        where: { tenantId },
      }),
      this.prisma.brand.findMany({
        where: { tenantId },
        include: {
          purchaseBatches: { where: { remainingPackets: { gt: 0 } } },
        },
      }),
    ]);

    // Metrics
    let todayBoxesSold = 0;
    let todayPacketsSold = 0;
    let todayTotalRevenue = 0;
    let todayNetProfit = 0;

    const brandSalesMap = new Map<string, { brandName: string; boxes: number; profit: number }>();

    for (const t of todayTxs) {
      todayTotalRevenue += t.totalAmount;
      todayNetProfit += t.netProfit;
      if (t.type === 'box_sale') {
        todayBoxesSold += t.qty;
      } else {
        todayPacketsSold += t.qty;
      }

      if (!brandSalesMap.has(t.brandId)) {
        brandSalesMap.set(t.brandId, {
          brandName: t.brand?.name || 'سیگار',
          boxes: 0,
          profit: 0,
        });
      }
      const bEntry = brandSalesMap.get(t.brandId)!;
      if (t.type === 'box_sale') bEntry.boxes += t.qty;
      bEntry.profit += t.netProfit;
    }

    // Top selling brand today
    const sortedBrands = Array.from(brandSalesMap.values()).sort((a, b) => b.profit - a.profit);
    const topSellingBrandToday = sortedBrands[0] || null;

    // Total inventory value across all open lots
    const totalInventoryValue = allBatches.reduce(
      (sum, b) => sum + b.remainingPackets * b.unitCostPerPacket,
      0,
    );

    // Total open customer debt
    const totalInvoiceDebt = invoices.reduce((sum, inv) => {
      if (inv.paymentStatus === 'CREDIT_DEBT' || inv.paymentStatus === 'PARTIAL') {
        return sum + (inv.totalAmount - inv.paidAmount);
      }
      return sum;
    }, 0);
    const totalRepayments = payments.reduce((sum, p) => sum + p.amount, 0);
    const totalCustomerDebt = Math.max(0, totalInvoiceDebt - totalRepayments);

    // Urgent low stock alerts
    const urgentReorderAlerts = [];
    for (const b of brands) {
      const ppb = b.packetsPerBox || 10;
      const totalPackets = b.purchaseBatches.reduce((s, batch) => s + batch.remainingPackets, 0);
      const boxes = Math.floor(totalPackets / ppb);
      const threshold = b.minBoxAlertThreshold ?? 5;

      if (boxes <= threshold) {
        urgentReorderAlerts.push({
          brandName: b.name,
          remainingBoxes: boxes,
          remainingPacks: totalPackets % ppb,
          minThreshold: threshold,
          recommendedOrderBoxes: Math.max(10, threshold * 3),
        });
      }
    }

    // Formatted Persian Message Text
    const formatNumber = (num: number) => num.toLocaleString('fa-IR');

    const alertLines =
      urgentReorderAlerts.length > 0
        ? urgentReorderAlerts
            .map(
              (a) =>
                `▫️ *${a.brandName}*: فقط ${formatNumber(a.remainingBoxes)} باکس مانده (سفارش پیشنهادی: ${formatNumber(a.recommendedOrderBoxes)} کارتن)`,
            )
            .join('\n')
        : '▫️ وضعیت موجودی تمام برندها مطلوب است.';

    const topBrandText = topSellingBrandToday
      ? `▫️ *${topSellingBrandToday.brandName}* (${formatNumber(topSellingBrandToday.boxes)} باکس — ${formatNumber(topSellingBrandToday.profit)} تومان سود)`
      : '▫️ امروز فروشی ثبت نشده است.';

    const messageText = `📊 *گزارش حسابداری و انبارداری روزانه*
📅 تاریخ: *${jalaliToday}*
🏪 فروشگاه: *${shopName}*

💰 *عملکرد فروش امروز:*
▫️ فروش باکس: *${formatNumber(todayBoxesSold)}* کارتن
▫️ فروش پاکت: *${formatNumber(todayPacketsSold)}* پاکت
▫️ فروش ناخالص امروز: *${formatNumber(todayTotalRevenue)}* تومان
▫️ سود خالص امروز: *${formatNumber(todayNetProfit)}* تومان
▫️ ارزش موجودی انبار: *${formatNumber(totalInventoryValue)}* تومان
▫️ مانده بدهی مشتریان: *${formatNumber(totalCustomerDebt)}* تومان

🌟 *پرفروش‌ترین برند امروز:*
${topBrandText}

⚠️ *هشدارهای سفارش فوری خرید (Reorder Alerts):*
${alertLines}

⏰ _زمان تهیه گزارش: ${currentTime}_`;

    return {
      reportDate: jalaliToday,
      shopName,
      metrics: {
        todayBoxesSold,
        todayPacketsSold,
        todayTotalRevenue,
        todayNetProfit,
        totalInventoryValue,
        totalCustomerDebt,
      },
      topSellingBrandToday,
      urgentReorderAlerts,
      messageText,
    };
  }

  async sendDailyReport(tenantId: string): Promise<{ ok: boolean; message: string }> {
    const setting = await this.prisma.botSetting.findUnique({
      where: { tenantId },
    });
    if (!setting || !setting.botToken || !setting.adminChatId) {
      return {
        ok: false,
        message: 'توکن ربات تلگرام یا شناسه چت مدیر در تنظیمات ذخیره نشده است.',
      };
    }

    try {
      const payload = await this.generateDailyReportPayload(tenantId);
      const url = `https://api.telegram.org/bot${setting.botToken}/sendMessage`;

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: setting.adminChatId,
          text: payload.messageText,
          parse_mode: 'Markdown',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        return {
          ok: false,
          message: `خطای تلگرام: ${data.description || 'عدم دسترسی به سرور تلگرام'}`,
        };
      }

      return {
        ok: true,
        message: 'گزارش روزانه با موفقیت به تلگرام مدیر ارسال شد.',
      };
    } catch (err: any) {
      this.logger.warn(`Failed to dispatch telegram report: ${err.message}`);
      return {
        ok: false,
        message: `خطا در اتصال به سرور تلگرام: ${err.message}`,
      };
    }
  }

  /** Non-blocking fire-and-forget alert */
  async sendAlert(tenantId: string, alertText: string): Promise<void> {
    try {
      const setting = await this.prisma.botSetting.findUnique({
        where: { tenantId },
      });
      if (!setting || !setting.botToken || !setting.adminChatId || !setting.enableLowStockAlert) {
        return;
      }

      const url = `https://api.telegram.org/bot${setting.botToken}/sendMessage`;
      await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: setting.adminChatId,
          text: `🚨 *هشدار انبارداری سیگار*\n\n${alertText}`,
          parse_mode: 'Markdown',
        }),
      }).catch((e) => this.logger.debug(`Alert send failed: ${e.message}`));
    } catch {
      // never throw
    }
  }
}
