import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface CheckoutDto {
  customerId?: string;
  customerName?: string;
  paymentStatus: 'PAID_CASH' | 'PAID_POS' | 'CREDIT_DEBT' | 'PARTIAL';
  paidAmount?: number;
  discount?: number;
  jalaliDate: string;
  time?: string;
  note?: string;
  items: Array<{
    brandId: string;
    brandName: string;
    saleType: 'BOX' | 'PACK';
    qty: number;
    unitPrice: number;
  }>;
}

@Injectable()
export class InvoicesService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string, options?: { customerId?: string; paymentStatus?: string }) {
    return this.prisma.invoice.findMany({
      where: {
        tenantId,
        ...(options?.customerId && { customerId: options.customerId }),
        ...(options?.paymentStatus && { paymentStatus: options.paymentStatus }),
      },
      include: {
        items: true,
        customer: true,
      },
      orderBy: { invoiceNumber: 'desc' },
    });
  }

  async findOne(id: string, tenantId: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id, tenantId },
      include: {
        items: true,
        customer: true,
        transactions: true,
      },
    });
    if (!invoice) {
      throw new NotFoundException('فاکتور یافت نشد');
    }
    return invoice;
  }

  async checkout(dto: CheckoutDto, tenantId: string) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('سبد خرید نمی‌تواند خالی باشد');
    }

    if ((dto.paymentStatus === 'CREDIT_DEBT' || dto.paymentStatus === 'PARTIAL') && !dto.customerId) {
      throw new BadRequestException('انتخاب مشتری برای فاکتورهای نسیه یا تسویه ناقص الزامی است');
    }

    const subtotal = dto.items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
    const discount = Math.max(0, Number(dto.discount) || 0);
    const totalAmount = Math.max(0, subtotal - discount);

    let paidAmount = Number(dto.paidAmount);
    if (isNaN(paidAmount)) {
      if (dto.paymentStatus === 'PAID_CASH' || dto.paymentStatus === 'PAID_POS') {
        paidAmount = totalAmount;
      } else {
        paidAmount = 0;
      }
    }
    if (paidAmount < 0 || paidAmount > totalAmount) {
      throw new BadRequestException('مبلغ پرداختی نامعتبر است');
    }

    let customerName = dto.customerName;
    if (dto.customerId) {
      const customer = await this.prisma.customer.findFirst({
        where: { id: dto.customerId, tenantId },
      });
      if (customer) {
        customerName = customer.fullName + (customer.shopName ? ` (${customer.shopName})` : '');
      }
    }

    const nowTime =
      dto.time ||
      new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', hour12: false });

    return this.prisma.$transaction(async (tx) => {
      // 1. Validate stock across all lines (including combined box + pack lines for the same brand)
      const brandMap = new Map<string, { brand: any; neededPackets: number }>();

      for (const item of dto.items) {
        if (!brandMap.has(item.brandId)) {
          const brand = await tx.brand.findFirst({
            where: { id: item.brandId, tenantId },
          });
          if (!brand) {
            throw new NotFoundException(`برند ${item.brandName || item.brandId} یافت نشد`);
          }
          brandMap.set(item.brandId, { brand, neededPackets: 0 });
        }
        const bInfo = brandMap.get(item.brandId)!;
        const packetsPerBox = bInfo.brand.packetsPerBox || 10;
        const linePackets = item.saleType === 'BOX' ? item.qty * packetsPerBox : item.qty;
        bInfo.neededPackets += linePackets;
      }

      // Check each brand's open batches against neededPackets
      for (const [brandId, { brand, neededPackets }] of brandMap.entries()) {
        const openBatches = await tx.purchaseBatch.findMany({
          where: { brandId, tenantId, remainingPackets: { gt: 0 } },
          orderBy: { createdAt: 'asc' },
        });
        const totalAvailable = openBatches.reduce((s, b) => s + b.remainingPackets, 0);
        if (totalAvailable < neededPackets) {
          const ppb = brand.packetsPerBox || 10;
          throw new BadRequestException(
            `موجودی ناکافی برای برند "${brand.name}". موجود: ${Math.floor(totalAvailable / ppb)} کارتن و ${totalAvailable % ppb} پاکت، درخواستی کل: ${Math.floor(neededPackets / ppb)} کارتن و ${neededPackets % ppb} پاکت`,
          );
        }
      }

      // 2. Determine next invoice number
      const lastInvoice = await tx.invoice.findFirst({
        where: { tenantId },
        orderBy: { invoiceNumber: 'desc' },
      });
      const invoiceNumber = (lastInvoice?.invoiceNumber || 0) + 1;

      // 3. Process FIFO depletion per line item
      let netInvoiceProfit = 0;
      const invoiceItemsData: any[] = [];
      const transactionsData: any[] = [];

      for (const item of dto.items) {
        const { brand } = brandMap.get(item.brandId)!;
        const packetsPerBox = brand.packetsPerBox || 10;
        const linePackets = item.saleType === 'BOX' ? item.qty * packetsPerBox : item.qty;
        const lineTotal = item.qty * item.unitPrice;

        const openBatches = await tx.purchaseBatch.findMany({
          where: { brandId: item.brandId, tenantId, remainingPackets: { gt: 0 } },
          orderBy: { createdAt: 'asc' },
        });

        let remainingToDeduct = linePackets;
        let lineCost = 0;

        for (const batch of openBatches) {
          if (remainingToDeduct <= 0) break;
          const take = Math.min(batch.remainingPackets, remainingToDeduct);
          lineCost += take * batch.unitCostPerPacket;
          await tx.purchaseBatch.update({
            where: { id: batch.id },
            data: { remainingPackets: batch.remainingPackets - take },
          });
          remainingToDeduct -= take;
        }

        const lineProfit = lineTotal - lineCost;
        netInvoiceProfit += lineProfit;
        const unitCost = Math.round(lineCost / item.qty);

        invoiceItemsData.push({
          brandId: item.brandId,
          brandName: item.brandName || brand.name,
          saleType: item.saleType,
          qty: item.qty,
          unitPrice: item.unitPrice,
          unitCost,
          lineTotal,
          lineProfit,
        });

        transactionsData.push({
          tenantId,
          brandId: item.brandId,
          type: item.saleType === 'BOX' ? 'box_sale' : 'pack_sale',
          qty: item.qty,
          unitPrice: item.unitPrice,
          unitCost,
          totalAmount: lineTotal,
          netProfit: lineProfit,
          jalaliDate: dto.jalaliDate,
          time: nowTime,
          note: `فاکتور #${invoiceNumber}`,
        });
      }

      // Net invoice profit adjusted for discount
      netInvoiceProfit = Math.max(0, netInvoiceProfit - discount);

      // 4. Create Invoice
      const invoice = await tx.invoice.create({
        data: {
          tenantId,
          invoiceNumber,
          customerId: dto.customerId || null,
          customerName: customerName || null,
          paymentStatus: dto.paymentStatus,
          subtotal,
          discount,
          totalAmount,
          paidAmount,
          netInvoiceProfit,
          jalaliDate: dto.jalaliDate,
          time: nowTime,
          note: dto.note || null,
          items: {
            create: invoiceItemsData,
          },
        },
        include: {
          items: true,
          customer: true,
        },
      });

      // 5. Create linked transactions
      for (const tData of transactionsData) {
        await tx.transaction.create({
          data: {
            ...tData,
            invoiceId: invoice.id,
          },
        });
      }

      return invoice;
    });
  }

  async delete(id: string, tenantId: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id, tenantId },
      include: {
        transactions: {
          include: { brand: true },
        },
      },
    });
    if (!invoice) {
      throw new NotFoundException('فاکتور یافت نشد');
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Rollback transactions and restore batch packets
      for (const t of invoice.transactions) {
        const packetsPerBox = t.brand.packetsPerBox || 10;
        let packetsToRestore = t.type === 'box_sale' ? t.qty * packetsPerBox : t.qty;

        const batches = await tx.purchaseBatch.findMany({
          where: { brandId: t.brandId, tenantId },
          orderBy: { createdAt: 'desc' },
        });

        for (const batch of batches) {
          if (packetsToRestore <= 0) break;
          const capacity = batch.initialPackets - batch.remainingPackets;
          if (capacity > 0) {
            const addBack = Math.min(capacity, packetsToRestore);
            await tx.purchaseBatch.update({
              where: { id: batch.id },
              data: { remainingPackets: batch.remainingPackets + addBack },
            });
            packetsToRestore -= addBack;
          }
        }

        if (packetsToRestore > 0 && batches.length > 0) {
          await tx.purchaseBatch.update({
            where: { id: batches[0].id },
            data: { remainingPackets: batches[0].remainingPackets + packetsToRestore },
          });
        }

        await tx.transaction.delete({ where: { id: t.id } });
      }

      // 2. Delete invoice (cascade deletes items)
      return tx.invoice.delete({
        where: { id },
      });
    });
  }
}
