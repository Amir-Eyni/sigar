import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TransactionsService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string, options?: { brandId?: string; invoiceId?: string; limit?: number }) {
    return this.prisma.transaction.findMany({
      where: {
        tenantId,
        ...(options?.brandId && { brandId: options.brandId }),
        ...(options?.invoiceId && { invoiceId: options.invoiceId }),
      },
      include: {
        brand: true,
      },
      orderBy: { createdAt: 'desc' },
      take: options?.limit || 200,
    });
  }

  async createBuy(
    tenantId: string,
    data: {
      brandId: string;
      qty: number;
      unitPrice: number;
      jalaliDate: string;
      time?: string;
      note?: string;
    },
  ) {
    const brand = await this.prisma.brand.findFirst({
      where: { id: data.brandId, tenantId },
    });
    if (!brand) {
      throw new NotFoundException('برند یافت نشد');
    }

    const packetsPerBox = brand.packetsPerBox || 10;
    const totalPackets = data.qty * packetsPerBox;
    const unitCostPerPacket = Math.round(data.unitPrice / packetsPerBox);
    const nowTime =
      data.time ||
      new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', hour12: false });

    const defaultWh = await this.prisma.warehouse.findFirst({
      where: { tenantId, isDefault: true },
    });
    const warehouseId = (data as any).warehouseId || defaultWh?.id || null;

    return this.prisma.$transaction(async (tx) => {
      // 1. Create PurchaseBatch for FIFO costing
      await tx.purchaseBatch.create({
        data: {
          tenantId,
          brandId: brand.id,
          warehouseId,
          initialPackets: totalPackets,
          remainingPackets: totalPackets,
          unitCostPerPacket,
          unitBoxBuyPrice: data.unitPrice,
          jalaliDate: data.jalaliDate,
          note: data.note || null,
        },
      });

      // 2. Create Transaction
      const transaction = await tx.transaction.create({
        data: {
          tenantId,
          brandId: brand.id,
          warehouseId,
          type: 'box_buy',
          qty: data.qty,
          unitPrice: data.unitPrice,
          unitCost: data.unitPrice,
          totalAmount: data.qty * data.unitPrice,
          netProfit: 0,
          jalaliDate: data.jalaliDate,
          time: nowTime,
          note: data.note || null,
        },
        include: { brand: true },
      });

      return transaction;
    });
  }

  async createSale(
    tenantId: string,
    data: {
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
    const brand = await this.prisma.brand.findFirst({
      where: { id: data.brandId, tenantId },
    });
    if (!brand) {
      throw new NotFoundException('برند یافت نشد');
    }

    const packetsPerBox = brand.packetsPerBox || 10;
    const packetsNeeded = data.type === 'box_sale' ? data.qty * packetsPerBox : data.qty;
    const totalAmount = data.qty * data.unitPrice;
    const nowTime =
      data.time ||
      new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', hour12: false });

    return this.prisma.$transaction(async (tx) => {
      // Fetch open FIFO batches
      const openBatches = await tx.purchaseBatch.findMany({
        where: {
          brandId: brand.id,
          tenantId,
          remainingPackets: { gt: 0 },
        },
        orderBy: { createdAt: 'asc' },
      });

      const totalAvailablePackets = openBatches.reduce((sum, b) => sum + b.remainingPackets, 0);
      if (totalAvailablePackets < packetsNeeded) {
        throw new BadRequestException(
          `موجودی کافی نیست! موجودی فعلی: ${Math.floor(totalAvailablePackets / packetsPerBox)} کارتن و ${totalAvailablePackets % packetsPerBox} پاکت، درخواستی: ${data.qty} ${data.type === 'box_sale' ? 'کارتن' : 'پاکت'}`,
        );
      }

      // FIFO depletion
      let remainingToDeduct = packetsNeeded;
      let totalCost = 0;

      for (const batch of openBatches) {
        if (remainingToDeduct <= 0) break;
        const take = Math.min(batch.remainingPackets, remainingToDeduct);
        totalCost += take * batch.unitCostPerPacket;
        await tx.purchaseBatch.update({
          where: { id: batch.id },
          data: { remainingPackets: batch.remainingPackets - take },
        });
        remainingToDeduct -= take;
      }

      const netProfit = totalAmount - totalCost;
      const unitCost = Math.round(totalCost / data.qty);

      return tx.transaction.create({
        data: {
          tenantId,
          brandId: brand.id,
          invoiceId: data.invoiceId || null,
          type: data.type,
          qty: data.qty,
          unitPrice: data.unitPrice,
          unitCost,
          totalAmount,
          netProfit,
          jalaliDate: data.jalaliDate,
          time: nowTime,
          note: data.note || null,
        },
        include: { brand: true },
      });
    });
  }

  async delete(id: string, tenantId: string) {
    const tx = await this.prisma.transaction.findFirst({
      where: { id, tenantId },
      include: { brand: true },
    });
    if (!tx) {
      throw new NotFoundException('تراکنش یافت نشد');
    }

    return this.prisma.$transaction(async (prismaTx) => {
      const packetsPerBox = tx.brand.packetsPerBox || 10;

      if (tx.type === 'box_buy') {
        // Rollback purchase: deduct packets from batches
        let packetsToDeduct = tx.qty * packetsPerBox;
        const batches = await prismaTx.purchaseBatch.findMany({
          where: { brandId: tx.brandId, tenantId },
          orderBy: { createdAt: 'desc' },
        });

        for (const batch of batches) {
          if (packetsToDeduct <= 0) break;
          const take = Math.min(batch.remainingPackets, packetsToDeduct);
          if (take > 0) {
            await prismaTx.purchaseBatch.update({
              where: { id: batch.id },
              data: { remainingPackets: batch.remainingPackets - take },
            });
            packetsToDeduct -= take;
          }
        }
      } else if (tx.type === 'box_sale' || tx.type === 'pack_sale') {
        // Rollback sale: restore packets into newest partially consumed or active batches
        let packetsToRestore = tx.type === 'box_sale' ? tx.qty * packetsPerBox : tx.qty;
        const batches = await prismaTx.purchaseBatch.findMany({
          where: { brandId: tx.brandId, tenantId },
          orderBy: { createdAt: 'desc' },
        });

        for (const batch of batches) {
          if (packetsToRestore <= 0) break;
          const capacity = batch.initialPackets - batch.remainingPackets;
          if (capacity > 0) {
            const addBack = Math.min(capacity, packetsToRestore);
            await prismaTx.purchaseBatch.update({
              where: { id: batch.id },
              data: { remainingPackets: batch.remainingPackets + addBack },
            });
            packetsToRestore -= addBack;
          }
        }

        // If any packets still remain to restore (e.g. batches were deleted), put them into newest batch
        if (packetsToRestore > 0 && batches.length > 0) {
          await prismaTx.purchaseBatch.update({
            where: { id: batches[0].id },
            data: { remainingPackets: batches[0].remainingPackets + packetsToRestore },
          });
        }
      }

      return prismaTx.transaction.delete({
        where: { id },
      });
    });
  }
}
