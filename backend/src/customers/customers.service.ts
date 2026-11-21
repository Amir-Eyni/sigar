import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CustomersService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string) {
    const customers = await this.prisma.customer.findMany({
      where: { tenantId },
      include: {
        invoices: true,
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return customers.map((customer) => {
      // Invoices debt: totalAmount - paidAmount for CREDIT_DEBT and PARTIAL invoices
      const invoiceDebt = customer.invoices.reduce((sum, inv) => {
        if (inv.paymentStatus === 'CREDIT_DEBT' || inv.paymentStatus === 'PARTIAL') {
          return sum + (inv.totalAmount - inv.paidAmount);
        }
        return sum;
      }, 0);

      const totalPayments = customer.payments.reduce((sum, p) => sum + p.amount, 0);
      const currentDebt = Math.max(0, invoiceDebt - totalPayments);

      return {
        id: customer.id,
        tenantId: customer.tenantId,
        fullName: customer.fullName,
        shopName: customer.shopName,
        phone: customer.phone,
        dueDate: customer.dueDate,
        note: customer.note,
        createdAt: customer.createdAt,
        totalInvoices: customer.invoices.length,
        totalDebt: currentDebt,
        payments: customer.payments,
      };
    });
  }

  async findOne(id: string, tenantId: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id, tenantId },
      include: {
        invoices: {
          include: { items: true },
          orderBy: { createdAt: 'desc' },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!customer) {
      throw new NotFoundException('مشتری یافت نشد');
    }

    const invoiceDebt = customer.invoices.reduce((sum, inv) => {
      if (inv.paymentStatus === 'CREDIT_DEBT' || inv.paymentStatus === 'PARTIAL') {
        return sum + (inv.totalAmount - inv.paidAmount);
      }
      return sum;
    }, 0);

    const totalPayments = customer.payments.reduce((sum, p) => sum + p.amount, 0);
    const currentDebt = Math.max(0, invoiceDebt - totalPayments);

    return {
      ...customer,
      totalDebt: currentDebt,
    };
  }

  async create(data: any, tenantId: string) {
    return this.prisma.customer.create({
      data: {
        tenantId,
        fullName: data.fullName,
        shopName: data.shopName || null,
        phone: data.phone || null,
        dueDate: data.dueDate || null,
        note: data.note || null,
      },
    });
  }

  async update(id: string, data: any, tenantId: string) {
    await this.findOne(id, tenantId);
    return this.prisma.customer.update({
      where: { id },
      data: {
        ...(data.fullName && { fullName: data.fullName }),
        ...(data.shopName !== undefined && { shopName: data.shopName }),
        ...(data.phone !== undefined && { phone: data.phone }),
        ...(data.dueDate !== undefined && { dueDate: data.dueDate }),
        ...(data.note !== undefined && { note: data.note }),
      },
    });
  }

  async delete(id: string, tenantId: string) {
    await this.findOne(id, tenantId);
    return this.prisma.customer.delete({
      where: { id },
    });
  }

  async addPayment(
    customerId: string,
    data: { amount: number; jalaliDate: string; time?: string; note?: string },
    tenantId: string,
  ) {
    await this.findOne(customerId, tenantId);
    const nowTime =
      data.time ||
      new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', hour12: false });

    return this.prisma.customerPayment.create({
      data: {
        tenantId,
        customerId,
        amount: Number(data.amount),
        jalaliDate: data.jalaliDate,
        time: nowTime,
        note: data.note || null,
      },
    });
  }

  async deletePayment(customerId: string, paymentId: string, tenantId: string) {
    const payment = await this.prisma.customerPayment.findFirst({
      where: { id: paymentId, customerId, tenantId },
    });
    if (!payment) {
      throw new NotFoundException('پرداخت یافت نشد');
    }
    return this.prisma.customerPayment.delete({
      where: { id: paymentId },
    });
  }
}
