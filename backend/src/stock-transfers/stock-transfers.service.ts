import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateStockTransferDto {
  fromWarehouseId: string;
  toWarehouseId: string;
  brandId: string;
  saleType: 'BOX' | 'PACK';
  qty: number;
  jalaliDate?: string;
  time?: string;
  note?: string;
}

@Injectable()
export class StockTransfersService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string) {
    return this.prisma.stockTransfer.findMany({
      where: { tenantId },
      include: {
        brand: true,
        fromWarehouse: true,
        toWarehouse: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: CreateStockTransferDto, tenantId: string, userId?: string) {
    if (!dto.fromWarehouseId || !dto.toWarehouseId) {
      throw new BadRequestException('انتخاب انبار مبدأ و مقصد الزامی است');
    }
    if (dto.fromWarehouseId === dto.toWarehouseId) {
      throw new BadRequestException('انبار مبدأ و مقصد نمی‌توانند یکسان باشند');
    }
    if (!dto.qty || dto.qty <= 0) {
      throw new BadRequestException('تعداد انتقال باید بزرگ‌تر از صفر باشد');
    }

    const brand = await this.prisma.brand.findFirst({
      where: { id: dto.brandId, tenantId },
    });
    if (!brand) {
      throw new NotFoundException('برند یافت نشد');
    }

    const fromWh = await this.prisma.warehouse.findFirst({
      where: { id: dto.fromWarehouseId, tenantId },
    });
    const toWh = await this.prisma.warehouse.findFirst({
      where: { id: dto.toWarehouseId, tenantId },
    });
    if (!fromWh || !toWh) {
      throw new NotFoundException('انبار مبدأ یا مقصد یافت نشد');
    }

    const packetsPerBox = brand.packetsPerBox || 10;
    const totalPackets = dto.saleType === 'BOX' ? dto.qty * packetsPerBox : dto.qty;

    const jalaliDate =
      dto.jalaliDate ||
      new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      })
        .format(new Date())
        .replace(/\//g, '/');

    const nowTime =
      dto.time ||
      new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', hour12: false });

    return this.prisma.$transaction(async (tx) => {
      // 1. Fetch open FIFO batches in source warehouse
      const sourceBatches = await tx.purchaseBatch.findMany({
        where: {
          brandId: brand.id,
          warehouseId: fromWh.id,
          tenantId,
          remainingPackets: { gt: 0 },
        },
        orderBy: { createdAt: 'asc' },
      });

      const availableInSource = sourceBatches.reduce((sum, b) => sum + b.remainingPackets, 0);
      if (availableInSource < totalPackets) {
        throw new BadRequestException(
          `موجودی ناکافی در انبار «${fromWh.name}». موجود: ${Math.floor(availableInSource / packetsPerBox)} باکس و ${availableInSource % packetsPerBox} پاکت، درخواستی: ${dto.qty} ${dto.saleType === 'BOX' ? 'باکس' : 'پاکت'}`,
        );
      }

      // 2. Deplete FIFO from source and create corresponding FIFO batches in destination
      let remainingToTransfer = totalPackets;
      let totalCostSum = 0;

      for (const batch of sourceBatches) {
        if (remainingToTransfer <= 0) break;
        const take = Math.min(batch.remainingPackets, remainingToTransfer);
        totalCostSum += take * batch.unitCostPerPacket;

        // Deduct from source batch
        await tx.purchaseBatch.update({
          where: { id: batch.id },
          data: { remainingPackets: batch.remainingPackets - take },
        });

        // Add to destination warehouse lot with identical unitCost
        await tx.purchaseBatch.create({
          data: {
            tenantId,
            brandId: brand.id,
            warehouseId: toWh.id,
            initialPackets: take,
            remainingPackets: take,
            unitCostPerPacket: batch.unitCostPerPacket,
            unitBoxBuyPrice: batch.unitBoxBuyPrice,
            jalaliDate,
            note: `انتقال از «${fromWh.name}» (حواله انتقال)`,
          },
        });

        remainingToTransfer -= take;
      }

      // 3. Get next transfer number
      const lastTransfer = await tx.stockTransfer.findFirst({
        where: { tenantId },
        orderBy: { transferNumber: 'desc' },
      });
      const transferNumber = (lastTransfer?.transferNumber || 0) + 1;

      // 4. Create StockTransfer record
      const transfer = await tx.stockTransfer.create({
        data: {
          tenantId,
          transferNumber,
          fromWarehouseId: fromWh.id,
          toWarehouseId: toWh.id,
          brandId: brand.id,
          saleType: dto.saleType,
          qty: dto.qty,
          totalPackets,
          unitCostPerPacket: Math.round(totalCostSum / totalPackets),
          jalaliDate,
          time: nowTime,
          note: dto.note?.trim() || null,
          createdByUserId: userId || null,
        },
        include: {
          brand: true,
          fromWarehouse: true,
          toWarehouse: true,
        },
      });

      return transfer;
    });
  }
}
