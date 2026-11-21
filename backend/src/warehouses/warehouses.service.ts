import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WarehousesService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string) {
    const warehouses = await this.prisma.warehouse.findMany({
      where: { tenantId, isActive: true },
      include: {
        purchaseBatches: {
          where: { remainingPackets: { gt: 0 } },
          include: { brand: true },
        },
      },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });

    return warehouses.map((wh) => {
      // Group batches by brand
      const brandMap = new Map<
        string,
        {
          brandId: string;
          brandName: string;
          color: string;
          packetsPerBox: number;
          totalPackets: number;
          inventoryValue: number;
        }
      >();

      for (const b of wh.purchaseBatches) {
        if (!brandMap.has(b.brandId)) {
          brandMap.set(b.brandId, {
            brandId: b.brandId,
            brandName: b.brand.name,
            color: b.brand.color,
            packetsPerBox: b.brand.packetsPerBox || 10,
            totalPackets: 0,
            inventoryValue: 0,
          });
        }
        const entry = brandMap.get(b.brandId)!;
        entry.totalPackets += b.remainingPackets;
        entry.inventoryValue += b.remainingPackets * b.unitCostPerPacket;
      }

      let totalBoxes = 0;
      let totalPacks = 0;
      let totalInventoryValue = 0;

      const brandsStock = Array.from(brandMap.values()).map((entry) => {
        const boxes = Math.floor(entry.totalPackets / entry.packetsPerBox);
        const packs = entry.totalPackets % entry.packetsPerBox;
        totalBoxes += boxes;
        totalPacks += packs;
        totalInventoryValue += entry.inventoryValue;

        return {
          brandId: entry.brandId,
          brandName: entry.brandName,
          color: entry.color,
          boxes,
          packs,
          totalPackets: entry.totalPackets,
          inventoryValue: entry.inventoryValue,
        };
      });

      return {
        id: wh.id,
        tenantId: wh.tenantId,
        name: wh.name,
        code: wh.code,
        location: wh.location,
        isDefault: wh.isDefault,
        isActive: wh.isActive,
        createdAt: wh.createdAt,
        totalBoxes,
        totalPacks,
        totalInventoryValue,
        brandsStock,
      };
    });
  }

  async findOne(id: string, tenantId: string) {
    const wh = await this.prisma.warehouse.findFirst({
      where: { id, tenantId },
      include: {
        purchaseBatches: {
          where: { remainingPackets: { gt: 0 } },
          include: { brand: true },
        },
      },
    });
    if (!wh) {
      throw new NotFoundException('انبار یافت نشد');
    }
    return wh;
  }

  async create(data: { name: string; code: string; location?: string; isDefault?: boolean }, tenantId: string) {
    const existing = await this.prisma.warehouse.findFirst({
      where: { tenantId, code: data.code.trim().toUpperCase() },
    });
    if (existing) {
      throw new BadRequestException('کد انبار تکراری است');
    }

    if (data.isDefault) {
      await this.prisma.warehouse.updateMany({
        where: { tenantId },
        data: { isDefault: false },
      });
    }

    return this.prisma.warehouse.create({
      data: {
        tenantId,
        name: data.name.trim(),
        code: data.code.trim().toUpperCase(),
        location: data.location?.trim() || null,
        isDefault: Boolean(data.isDefault),
        isActive: true,
      },
    });
  }

  async update(
    id: string,
    data: { name?: string; code?: string; location?: string; isDefault?: boolean; isActive?: boolean },
    tenantId: string,
  ) {
    const wh = await this.findOne(id, tenantId);

    if (data.code && data.code.trim().toUpperCase() !== wh.code) {
      const existing = await this.prisma.warehouse.findFirst({
        where: { tenantId, code: data.code.trim().toUpperCase() },
      });
      if (existing) {
        throw new BadRequestException('کد انبار تکراری است');
      }
    }

    if (data.isDefault) {
      await this.prisma.warehouse.updateMany({
        where: { tenantId, id: { not: id } },
        data: { isDefault: false },
      });
    }

    return this.prisma.warehouse.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name.trim() }),
        ...(data.code && { code: data.code.trim().toUpperCase() }),
        ...(data.location !== undefined && { location: data.location?.trim() || null }),
        ...(data.isDefault !== undefined && { isDefault: data.isDefault }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
    });
  }

  async delete(id: string, tenantId: string) {
    const wh = await this.findOne(id, tenantId);

    if (wh.isDefault) {
      throw new BadRequestException('امکان حذف انبار پیش‌فرض وجود ندارد');
    }

    const openBatches = await this.prisma.purchaseBatch.findFirst({
      where: { warehouseId: id, remainingPackets: { gt: 0 } },
    });
    if (openBatches) {
      throw new BadRequestException('این انبار دارای موجودی کالا است و تا زمان تخلیه یا انتقال کالاها قابل حذف نیست');
    }

    return this.prisma.warehouse.delete({
      where: { id },
    });
  }
}
