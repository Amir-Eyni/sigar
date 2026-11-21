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

  async resetSample(tenantId: string) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Clear invoices and items
      await tx.invoiceItem.deleteMany({
        where: { invoice: { tenantId } },
      });
      await tx.invoice.deleteMany({
        where: { tenantId },
      });

      // 2. Clear stock transfers
      await tx.stockTransfer.deleteMany({
        where: { tenantId },
      });

      // 3. Clear transactions
      await tx.transaction.deleteMany({
        where: { tenantId },
      });

      // 4. Clear purchase batches
      await tx.purchaseBatch.deleteMany({
        where: { tenantId },
      });

      // 5. Clear customer payments & customers
      await tx.customerPayment.deleteMany({
        where: { tenantId },
      });
      await tx.customer.deleteMany({
        where: { tenantId },
      });

      // 6. Clear brands
      await tx.brand.deleteMany({
        where: { tenantId },
      });

      // 7. Ensure default warehouses exist
      let whMain = await tx.warehouse.findFirst({
        where: { tenantId, code: 'MAIN' },
      });
      if (!whMain) {
        whMain = await tx.warehouse.create({
          data: {
            id: 'wh-main',
            tenantId,
            name: 'انبار مرکزی',
            code: 'MAIN',
            location: 'مرکز پخش و دپوی اصلی',
            isDefault: true,
            isActive: true,
          },
        });
      }

      let whShop = await tx.warehouse.findFirst({
        where: { tenantId, code: 'SHOP' },
      });
      if (!whShop) {
        whShop = await tx.warehouse.create({
          data: {
            id: 'wh-shop',
            tenantId,
            name: 'فروشگاه / ویترین',
            code: 'SHOP',
            location: 'فروشگاه اصلی و کانتر فروش',
            isDefault: false,
            isActive: true,
          },
        });
      }

      // 8. Re-seed default brands, batches, transactions
      const brandsData = [
        {
          id: 'winston-red',
          name: 'وینستون قرمز (Winston Red)',
          color: 'rose',
          packetsPerBox: 10,
          boxBuyPrice: 620000,
          boxSellPrice: 680000,
          packBuyPrice: 62000,
          packSellPrice: 72000,
          barcodeBox: '6261234500011',
          barcodePack: '6261234500028',
          minBoxAlertThreshold: 5,
          buyQty: 50,
          boxSaleQty: 28,
          packSaleQty: 45,
        },
        {
          id: 'marlboro-gold',
          name: 'مارلبرو گلد (Marlboro Gold)',
          color: 'amber',
          packetsPerBox: 10,
          boxBuyPrice: 780000,
          boxSellPrice: 850000,
          packBuyPrice: 78000,
          packSellPrice: 90000,
          barcodeBox: '6261234500035',
          barcodePack: '6261234500042',
          minBoxAlertThreshold: 3,
          buyQty: 30,
          boxSaleQty: 12,
          packSaleQty: 60,
        },
        {
          id: 'winston-blue',
          name: 'وینستون آبی (Winston Blue)',
          color: 'blue',
          packetsPerBox: 10,
          boxBuyPrice: 610000,
          boxSellPrice: 660000,
          packBuyPrice: 61000,
          packSellPrice: 70000,
          barcodeBox: '6261234500059',
          barcodePack: '6261234500066',
          minBoxAlertThreshold: 4,
          buyQty: 40,
          boxSaleQty: 22,
          packSaleQty: 30,
        },
        {
          id: 'bahman-small',
          name: 'بهمن کوچک (Bahman)',
          color: 'emerald',
          packetsPerBox: 20,
          boxBuyPrice: 450000,
          boxSellPrice: 500000,
          packBuyPrice: 22500,
          packSellPrice: 27000,
          barcodeBox: '6261234500073',
          barcodePack: '6261234500080',
          minBoxAlertThreshold: 10,
          buyQty: 25,
          boxSaleQty: 18,
          packSaleQty: 120,
        },
      ];

      for (const b of brandsData) {
        const brand = await tx.brand.create({
          data: {
            id: b.id,
            tenantId,
            name: b.name,
            color: b.color,
            packetsPerBox: b.packetsPerBox,
            boxBuyPrice: b.boxBuyPrice,
            boxSellPrice: b.boxSellPrice,
            packBuyPrice: b.packBuyPrice,
            packSellPrice: b.packSellPrice,
            barcodeBox: b.barcodeBox,
            barcodePack: b.barcodePack,
            minBoxAlertThreshold: b.minBoxAlertThreshold,
          },
        });

        const initialPackets = b.buyQty * b.packetsPerBox;
        const soldPackets = b.boxSaleQty * b.packetsPerBox + b.packSaleQty;
        const remainingPackets = Math.max(0, initialPackets - soldPackets);
        const unitCostPerPacket = Math.round(b.boxBuyPrice / b.packetsPerBox);

        await tx.purchaseBatch.create({
          data: {
            id: `batch-${b.id}`,
            tenantId,
            brandId: brand.id,
            warehouseId: whMain.id,
            initialPackets,
            remainingPackets,
            unitCostPerPacket,
            unitBoxBuyPrice: b.boxBuyPrice,
            jalaliDate: '1405/08/10',
            note: 'خرید عمده اولیه',
          },
        });

        await tx.transaction.create({
          data: {
            id: `tx-buy-${b.id}`,
            tenantId,
            brandId: brand.id,
            warehouseId: whMain.id,
            type: 'box_buy',
            qty: b.buyQty,
            unitPrice: b.boxBuyPrice,
            unitCost: b.boxBuyPrice,
            totalAmount: b.buyQty * b.boxBuyPrice,
            netProfit: 0,
            jalaliDate: '1405/08/10',
            time: '09:00',
            note: 'خرید اولیه',
          },
        });

        await tx.transaction.create({
          data: {
            id: `tx-box-sale-${b.id}`,
            tenantId,
            brandId: brand.id,
            warehouseId: whShop.id,
            type: 'box_sale',
            qty: b.boxSaleQty,
            unitPrice: b.boxSellPrice,
            unitCost: b.boxBuyPrice,
            totalAmount: b.boxSaleQty * b.boxSellPrice,
            netProfit: b.boxSaleQty * (b.boxSellPrice - b.boxBuyPrice),
            jalaliDate: '1405/08/15',
            time: '11:00',
            note: 'فروش باکس عمده',
          },
        });

        await tx.transaction.create({
          data: {
            id: `tx-pack-sale-${b.id}`,
            tenantId,
            brandId: brand.id,
            warehouseId: whShop.id,
            type: 'pack_sale',
            qty: b.packSaleQty,
            unitPrice: b.packSellPrice,
            unitCost: unitCostPerPacket,
            totalAmount: b.packSaleQty * b.packSellPrice,
            netProfit: b.packSaleQty * (b.packSellPrice - unitCostPerPacket),
            jalaliDate: '1405/08/18',
            time: '18:00',
            note: 'فروش پاکت خرده',
          },
        });
      }

      // 9. Re-create sample customer
      await tx.customer.create({
        data: {
          id: 'cust-1',
          tenantId,
          fullName: 'علی محمدی',
          shopName: 'سوپرمارکت بهار',
          phone: '09121112233',
          dueDate: '1405/09/01',
          note: 'مشتری معتبر خیابان بهار',
        },
      });

      return { ok: true, message: 'داده‌ها به حالت نمونه اولیه بازنشانی شدند' };
    });
  }
}
