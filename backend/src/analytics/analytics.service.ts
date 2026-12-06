import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Jalali (Persian) calendar helpers.
 * Dates are stored as zero padded ASCII strings (`YYYY/MM/DD`) so plain
 * lexicographic comparison is chronologically correct.
 */
const jalaliFormatter = new Intl.DateTimeFormat('en-u-ca-persian', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function toJalali(date: Date): string {
  const parts = jalaliFormatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const year = get('year').replace(/\D/g, '');
  const month = get('month').padStart(2, '0');
  const day = get('day').padStart(2, '0');
  return `${year}/${month}/${day}`;
}

function daysAgoJalali(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toJalali(date);
}

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getSummary(tenantId: string) {
    const brands = await this.prisma.brand.findMany({
      where: { tenantId },
      include: {
        purchaseBatches: { where: { remainingPackets: { gt: 0 } } },
      },
    });

    const totalInventoryValue = brands.reduce((total, brand) => {
      return (
        total +
        brand.purchaseBatches.reduce((bSum, b) => bSum + b.remainingPackets * b.unitCostPerPacket, 0)
      );
    }, 0);

    const transactions = await this.prisma.transaction.findMany({
      where: {
        tenantId,
        type: { in: ['box_sale', 'pack_sale'] },
      },
    });

    const totalSalesRevenue = transactions.reduce((sum, t) => sum + t.totalAmount, 0);
    const totalNetProfit = transactions.reduce((sum, t) => sum + t.netProfit, 0);

    const invoices = await this.prisma.invoice.findMany({
      where: { tenantId },
    });

    const payments = await this.prisma.customerPayment.findMany({
      where: { tenantId },
    });

    const totalInvoiceDebt = invoices.reduce((sum, inv) => {
      if (inv.paymentStatus === 'CREDIT_DEBT' || inv.paymentStatus === 'PARTIAL') {
        return sum + (inv.totalAmount - inv.paidAmount);
      }
      return sum;
    }, 0);

    const totalCustomerRepayments = payments.reduce((sum, p) => sum + p.amount, 0);
    const openCustomerDebt = Math.max(0, totalInvoiceDebt - totalCustomerRepayments);

    return {
      totalInventoryValue,
      totalSalesRevenue,
      totalNetProfit,
      totalBrandsCount: brands.length,
      totalInvoicesCount: invoices.length,
      openCustomerDebt,
    };
  }

  async getProfitRanking(tenantId: string) {
    const brands = await this.prisma.brand.findMany({
      where: { tenantId },
      include: {
        transactions: true,
      },
    });

    const ranking = brands.map((brand) => {
      const sales = brand.transactions.filter((t) => t.type === 'box_sale' || t.type === 'pack_sale');
      const revenue = sales.reduce((sum, t) => sum + t.totalAmount, 0);
      const profit = sales.reduce((sum, t) => sum + t.netProfit, 0);
      const soldBoxes = sales
        .filter((t) => t.type === 'box_sale')
        .reduce((sum, t) => sum + t.qty, 0);
      const soldPacks = sales
        .filter((t) => t.type === 'pack_sale')
        .reduce((sum, t) => sum + t.qty, 0);
      const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;

      return {
        brandId: brand.id,
        brandName: brand.name,
        color: brand.color,
        revenue,
        profit,
        marginPercent,
        soldBoxes,
        soldPacks,
      };
    });

    return ranking.sort((a, b) => b.profit - a.profit);
  }

  async getLowStockAlerts(tenantId: string) {
    const brands = await this.prisma.brand.findMany({
      where: { tenantId },
      include: {
        purchaseBatches: { where: { remainingPackets: { gt: 0 } } },
      },
    });

    const lowStock = [];
    for (const b of brands) {
      const remainingPackets = b.purchaseBatches.reduce((sum, batch) => sum + batch.remainingPackets, 0);
      const packetsPerBox = b.packetsPerBox || 10;
      const currentBoxes = Math.floor(remainingPackets / packetsPerBox);
      const threshold = b.minBoxAlertThreshold ?? 5;

      if (currentBoxes <= threshold) {
        lowStock.push({
          id: b.id,
          name: b.name,
          currentBoxes,
          currentPacks: remainingPackets % packetsPerBox,
          minThreshold: threshold,
        });
      }
    }

    return lowStock;
  }

  async getBiOverview(tenantId: string, days = 30) {
    // Clamp the requested window so a malformed query cannot produce nonsense.
    const windowDays = Math.min(365, Math.max(1, Math.floor(Number(days)) || 30));
    const cutoffDate = daysAgoJalali(windowDays);
    const [brands, warehouses, invoices, payments, customers, transactions] = await Promise.all([
      this.prisma.brand.findMany({
        where: { tenantId },
        include: {
          purchaseBatches: { where: { remainingPackets: { gt: 0 } } },
          transactions: true,
        },
      }),
      this.prisma.warehouse.findMany({
        where: { tenantId, isActive: true },
        include: {
          purchaseBatches: { where: { remainingPackets: { gt: 0 } } },
        },
      }),
      this.prisma.invoice.findMany({
        where: { tenantId },
        include: { items: true },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.customerPayment.findMany({
        where: { tenantId },
      }),
      this.prisma.customer.findMany({
        where: { tenantId },
        include: { invoices: true, payments: true },
      }),
      this.prisma.transaction.findMany({
        where: {
          tenantId,
          type: { in: ['box_sale', 'pack_sale'] },
        },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    // 1. Daily Time-Series (Revenue, Cost, Profit, Boxes, Packs)
    // Only sales inside the requested window are included.
    const windowTransactions = transactions.filter((tx) => tx.jalaliDate >= cutoffDate);

    const dailyMap = new Map<
      string,
      {
        date: string;
        revenue: number;
        cost: number;
        profit: number;
        boxesSold: number;
        packsSold: number;
        txCount: number;
      }
    >();

    for (const tx of windowTransactions) {
      const dateKey = tx.jalaliDate;
      if (!dailyMap.has(dateKey)) {
        dailyMap.set(dateKey, {
          date: dateKey,
          revenue: 0,
          cost: 0,
          profit: 0,
          boxesSold: 0,
          packsSold: 0,
          txCount: 0,
        });
      }
      const entry = dailyMap.get(dateKey)!;
      entry.revenue += tx.totalAmount;
      entry.profit += tx.netProfit;
      entry.cost += tx.totalAmount - tx.netProfit;
      entry.txCount += 1;
      if (tx.type === 'box_sale') {
        entry.boxesSold += tx.qty;
      } else {
        entry.packsSold += tx.qty;
      }
    }

    const dailyTimeSeries = Array.from(dailyMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );

    // 2. Payment Method Breakdown
    const paymentMethods: Record<string, { count: number; totalAmount: number; paidAmount: number }> = {
      PAID_CASH: { count: 0, totalAmount: 0, paidAmount: 0 },
      PAID_POS: { count: 0, totalAmount: 0, paidAmount: 0 },
      CREDIT_DEBT: { count: 0, totalAmount: 0, paidAmount: 0 },
      PARTIAL: { count: 0, totalAmount: 0, paidAmount: 0 },
    };

    for (const inv of invoices) {
      const status = inv.paymentStatus in paymentMethods ? inv.paymentStatus : 'PAID_CASH';
      paymentMethods[status].count += 1;
      paymentMethods[status].totalAmount += inv.totalAmount;
      paymentMethods[status].paidAmount += inv.paidAmount;
    }

    // 3. ABC Classification & Profit Ranking
    const brandProfits = brands.map((b) => {
      const sales = b.transactions.filter(
        (t) =>
          (t.type === 'box_sale' || t.type === 'pack_sale') && t.jalaliDate >= cutoffDate,
      );
      const revenue = sales.reduce((s, t) => s + t.totalAmount, 0);
      const profit = sales.reduce((s, t) => s + t.netProfit, 0);
      const soldBoxes = sales.filter((t) => t.type === 'box_sale').reduce((s, t) => s + t.qty, 0);
      const soldPacks = sales.filter((t) => t.type === 'pack_sale').reduce((s, t) => s + t.qty, 0);
      const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;
      const totalPacketsInStock = b.purchaseBatches.reduce((s, batch) => s + batch.remainingPackets, 0);
      const inventoryCost = b.purchaseBatches.reduce(
        (s, batch) => s + batch.remainingPackets * batch.unitCostPerPacket,
        0,
      );

      return {
        brandId: b.id,
        brandName: b.name,
        color: b.color,
        packetsPerBox: b.packetsPerBox,
        revenue,
        profit,
        marginPercent,
        soldBoxes,
        soldPacks,
        totalPacketsInStock,
        inventoryCost,
      };
    });

    brandProfits.sort((a, b) => b.profit - a.profit);
    const totalProfitSum = brandProfits.reduce((s, b) => s + Math.max(0, b.profit), 0) || 1;

    let cumulativeProfit = 0;
    const abcClassification = brandProfits.map((item, index) => {
      const shareOfTotal = Math.round((Math.max(0, item.profit) / totalProfitSum) * 100);
      cumulativeProfit += Math.max(0, item.profit);
      const cumulativeShare = Math.round((cumulativeProfit / totalProfitSum) * 100);

      // The biggest profit driver is always class A, even when it alone
      // accounts for more than 90% of the total profit.
      let category: 'A' | 'B' | 'C' = 'A';
      if (index > 0) {
        if (cumulativeShare > 90) {
          category = 'C';
        } else if (cumulativeShare > 70) {
          category = 'B';
        }
      }

      return {
        ...item,
        shareOfTotal,
        cumulativeShare,
        category,
      };
    });

    // 4. Smart Reorder & Dead-Stock Analysis
    const smartReorderAndDeadStock = brands.map((b) => {
      const packetsPerBox = b.packetsPerBox || 10;
      const sales = b.transactions.filter(
        (t) =>
          (t.type === 'box_sale' || t.type === 'pack_sale') && t.jalaliDate >= cutoffDate,
      );
      const totalSoldPackets = sales.reduce(
        (s, t) => s + (t.type === 'box_sale' ? t.qty * packetsPerBox : t.qty),
        0,
      );

      const dailyBurnRate = Number((totalSoldPackets / windowDays).toFixed(1));
      const totalStockPackets = b.purchaseBatches.reduce((s, batch) => s + batch.remainingPackets, 0);
      const remainingBoxes = Math.floor(totalStockPackets / packetsPerBox);
      const remainingPacks = totalStockPackets % packetsPerBox;
      const capitalTiedUp = b.purchaseBatches.reduce(
        (s, batch) => s + batch.remainingPackets * batch.unitCostPerPacket,
        0,
      );

      const estimatedDaysLeft =
        dailyBurnRate > 0 ? Math.round(totalStockPackets / dailyBurnRate) : null;
      const recommendedOrderBoxes =
        dailyBurnRate > 0
          ? Math.max(5, Math.ceil((dailyBurnRate * 14) / packetsPerBox))
          : 0;

      const isDeadStock = totalStockPackets > 0 && totalSoldPackets === 0;

      return {
        brandId: b.id,
        brandName: b.name,
        color: b.color,
        remainingBoxes,
        remainingPacks,
        totalStockPackets,
        dailyBurnRate,
        estimatedDaysLeft,
        recommendedOrderBoxes,
        capitalTiedUp,
        isDeadStock,
      };
    });

    // 5. Warehouse Distribution
    // Total inventory value is computed from every brand batch (including
    // batches that are not assigned to a warehouse) to stay consistent with
    // the summary endpoint, while the distribution below is per warehouse.
    const totalInventoryValue = brands.reduce(
      (sum, brand) =>
        sum +
        brand.purchaseBatches.reduce(
          (batchSum, batch) => batchSum + batch.remainingPackets * batch.unitCostPerPacket,
          0,
        ),
      0,
    );
    let totalStockAllWarehouses = 0;
    const whStats = warehouses.map((wh) => {
      let boxes = 0;
      let packs = 0;
      let value = 0;

      for (const batch of wh.purchaseBatches) {
        const brand = brands.find((b) => b.id === batch.brandId);
        const ppb = brand?.packetsPerBox || 10;
        boxes += Math.floor(batch.remainingPackets / ppb);
        packs += batch.remainingPackets % ppb;
        value += batch.remainingPackets * batch.unitCostPerPacket;
      }
      totalStockAllWarehouses += value;

      return {
        id: wh.id,
        name: wh.name,
        code: wh.code,
        isDefault: wh.isDefault,
        boxes,
        packs,
        value,
      };
    });

    const warehouseDistribution = whStats.map((wh) => ({
      ...wh,
      sharePercent:
        totalStockAllWarehouses > 0 ? Math.round((wh.value / totalStockAllWarehouses) * 100) : 0,
    }));

    // 6. Top 5 Debtors
    const debtorList = customers
      .map((c) => {
        const invDebt = c.invoices.reduce((s, inv) => {
          if (inv.paymentStatus === 'CREDIT_DEBT' || inv.paymentStatus === 'PARTIAL') {
            return s + (inv.totalAmount - inv.paidAmount);
          }
          return s;
        }, 0);
        const paymentsTotal = c.payments.reduce((s, p) => s + p.amount, 0);
        const openDebt = Math.max(0, invDebt - paymentsTotal);

        return {
          id: c.id,
          fullName: c.fullName,
          shopName: c.shopName,
          phone: c.phone,
          dueDate: c.dueDate,
          openDebt,
        };
      })
      .filter((c) => c.openDebt > 0)
      .sort((a, b) => b.openDebt - a.openDebt)
      .slice(0, 5);

    return {
      dailyTimeSeries,
      paymentMethods,
      abcClassification,
      smartReorderAndDeadStock,
      warehouseDistribution,
      topDebtors: debtorList,
      totalInventoryValue,
    };
  }
}
