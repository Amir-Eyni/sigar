import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BrandsService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string) {
    const brands = await this.prisma.brand.findMany({
      where: { tenantId },
      include: {
        purchaseBatches: {
          where: { remainingPackets: { gt: 0 } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return brands.map((brand) => {
      const totalRemainingPackets = brand.purchaseBatches.reduce(
        (sum, b) => sum + b.remainingPackets,
        0,
      );
      const packetsPerBox = brand.packetsPerBox || 10;
      const currentBoxes = Math.floor(totalRemainingPackets / packetsPerBox);
      const currentPacks = totalRemainingPackets % packetsPerBox;
      const totalInventoryValue = brand.purchaseBatches.reduce(
        (sum, b) => sum + b.remainingPackets * b.unitCostPerPacket,
        0,
      );

      return {
        id: brand.id,
        tenantId: brand.tenantId,
        name: brand.name,
        color: brand.color,
        packetsPerBox: brand.packetsPerBox,
        boxBuyPrice: brand.boxBuyPrice,
        boxSellPrice: brand.boxSellPrice,
        packBuyPrice: brand.packBuyPrice,
        packSellPrice: brand.packSellPrice,
        barcodeBox: brand.barcodeBox,
        barcodePack: brand.barcodePack,
        minBoxAlertThreshold: brand.minBoxAlertThreshold,
        currentBoxes,
        currentPacks,
        totalRemainingPackets,
        totalInventoryValue,
        createdAt: brand.createdAt,
        updatedAt: brand.updatedAt,
      };
    });
  }

  async findOne(id: string, tenantId: string) {
    const brand = await this.prisma.brand.findFirst({
      where: { id, tenantId },
      include: {
        purchaseBatches: {
          where: { remainingPackets: { gt: 0 } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!brand) {
      throw new NotFoundException('برند یافت نشد');
    }
    const totalRemainingPackets = brand.purchaseBatches.reduce(
      (sum, b) => sum + b.remainingPackets,
      0,
    );
    const packetsPerBox = brand.packetsPerBox || 10;
    return {
      ...brand,
      currentBoxes: Math.floor(totalRemainingPackets / packetsPerBox),
      currentPacks: totalRemainingPackets % packetsPerBox,
      totalRemainingPackets,
    };
  }

  async create(data: any, tenantId: string) {
    return this.prisma.brand.create({
      data: {
        tenantId,
        name: data.name,
        color: data.color || 'rose',
        packetsPerBox: Number(data.packetsPerBox) || 10,
        boxBuyPrice: Number(data.boxBuyPrice) || 0,
        boxSellPrice: Number(data.boxSellPrice) || 0,
        packBuyPrice: Number(data.packBuyPrice) || 0,
        packSellPrice: Number(data.packSellPrice) || 0,
        barcodeBox: data.barcodeBox || null,
        barcodePack: data.barcodePack || null,
        minBoxAlertThreshold: data.minBoxAlertThreshold ? Number(data.minBoxAlertThreshold) : null,
      },
    });
  }

  async update(id: string, data: any, tenantId: string) {
    await this.findOne(id, tenantId);
    return this.prisma.brand.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.color && { color: data.color }),
        ...(data.packetsPerBox !== undefined && { packetsPerBox: Number(data.packetsPerBox) }),
        ...(data.boxBuyPrice !== undefined && { boxBuyPrice: Number(data.boxBuyPrice) }),
        ...(data.boxSellPrice !== undefined && { boxSellPrice: Number(data.boxSellPrice) }),
        ...(data.packBuyPrice !== undefined && { packBuyPrice: Number(data.packBuyPrice) }),
        ...(data.packSellPrice !== undefined && { packSellPrice: Number(data.packSellPrice) }),
        ...(data.barcodeBox !== undefined && { barcodeBox: data.barcodeBox }),
        ...(data.barcodePack !== undefined && { barcodePack: data.barcodePack }),
        ...(data.minBoxAlertThreshold !== undefined && {
          minBoxAlertThreshold: data.minBoxAlertThreshold ? Number(data.minBoxAlertThreshold) : null,
        }),
      },
    });
  }

  async delete(id: string, tenantId: string) {
    await this.findOne(id, tenantId);
    return this.prisma.brand.delete({
      where: { id },
    });
  }

  async bulkUpdatePrices(
    updates: Array<{
      id: string;
      boxBuyPrice?: number;
      boxSellPrice?: number;
      packBuyPrice?: number;
      packSellPrice?: number;
    }>,
    tenantId: string,
  ) {
    return this.prisma.$transaction(
      updates.map((item) =>
        this.prisma.brand.updateMany({
          where: { id: item.id, tenantId },
          data: {
            ...(item.boxBuyPrice !== undefined && { boxBuyPrice: Number(item.boxBuyPrice) }),
            ...(item.boxSellPrice !== undefined && { boxSellPrice: Number(item.boxSellPrice) }),
            ...(item.packBuyPrice !== undefined && { packBuyPrice: Number(item.packBuyPrice) }),
            ...(item.packSellPrice !== undefined && { packSellPrice: Number(item.packSellPrice) }),
          },
        }),
      ),
    );
  }

}
