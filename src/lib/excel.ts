import * as XLSX from 'xlsx';
import type { Brand, Customer, Invoice } from '../types';
import { getBrandMetrics, getCustomerDebt } from './calculations';
import { PAYMENT_STATUSES } from './constants';
import { formatJalali, todayJalali } from './persianDate';

/**
 * Phase 2 (MOD_203 / MOD_202) Excel Export Utilities using SheetJS.
 */

export function exportCustomersToExcel(customers: Customer[], invoices: Invoice[]): void {
  const rows = customers.map((c, index) => {
    const debt = getCustomerDebt(c, invoices);
    return {
      'ردیف': index + 1,
      'نام فروشگاه': c.shopName || '-',
      'نام شخص': c.fullName || '-',
      'شماره تماس': c.phone || '-',
      'مانده بدهی (تومان)': debt.totalDebt,
      'کل فاکتورهای نسیه (تومان)': debt.invoicedDebt,
      'کل پرداخت‌ها (تومان)': debt.paidTotal,
      'تعداد فاکتور باز': debt.openInvoiceCount,
      'تاریخ سررسید تسویه': c.dueDate ? formatJalali(c.dueDate) : '-',
      'آخرین تراکنش': debt.lastTransactionDate ? formatJalali(debt.lastTransactionDate) : '-',
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'مشتریان و نسیه');
  const stamp = todayJalali().replace(/\//g, '-');
  XLSX.writeFile(wb, `customers-ledger-${stamp}.xlsx`);
}

export function exportInvoicesToExcel(invoices: Invoice[]): void {
  const rows = invoices.map((inv) => {
    const itemsSummary = inv.items
      .map((it) => `${it.brandName} (${it.saleType === 'BOX' ? 'باکس' : 'پاکت'} × ${it.qty})`)
      .join('، ');

    const statusMeta = PAYMENT_STATUSES[inv.paymentStatus];

    return {
      'شماره فاکتور': inv.invoiceNumber,
      'تاریخ': formatJalali(inv.date),
      'ساعت': inv.time,
      'مشتری': inv.customerName || 'گذری',
      'اقلام': itemsSummary,
      'تعداد قلم کالا': inv.items.reduce((s, it) => s + it.qty, 0),
      'وضعیت پرداخت': statusMeta.label,
      'مبلغ تخفیف (تومان)': inv.discountAmount,
      'پرداخت‌شده نقداً (تومان)': inv.paidAmount,
      'مبلغ قابل پرداخت (تومان)': inv.totalPayable,
      'سود فاکتور (تومان)': inv.netInvoiceProfit,
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'فاکتورها');
  const stamp = todayJalali().replace(/\//g, '-');
  XLSX.writeFile(wb, `invoices-${stamp}.xlsx`);
}

export function exportInventoryToExcel(brands: Brand[]): void {
  const rows = brands.map((b, index) => {
    const m = getBrandMetrics(b);
    return {
      'ردیف': index + 1,
      'نام برند': b.name,
      'بارکد باکس': b.barcodeBox || '-',
      'بارکد پاکت': b.barcodePack || '-',
      'پاکت در هر باکس': b.packetsPerBox,
      'قیمت خرید باکس (تومان)': b.boxBuyPrice,
      'قیمت فروش باکس (تومان)': b.boxSellPrice,
      'قیمت خرید پاکت (تومان)': b.packetBuyPrice,
      'قیمت فروش پاکت (تومان)': b.packetSellPrice,
      'موجودی باکس کامل': m.remainingFullBoxes,
      'موجودی پاکت باز': m.remainingLoosePackets,
      'کل پاکت موجود': m.remainingTotalPackets,
      'ارزش موجودی (تومان)': m.inventoryValue,
      'سود هر باکس (تومان)': m.profitPerBox,
      'سود هر پاکت (تومان)': m.profitPerPack,
      'کل باکس خریداری‌شده': m.totalBoxesBought,
      'باکس فروخته‌شده': m.boxesSold,
      'پاکت فروخته‌شده': m.packetsSold,
      'سود تحقق‌یافته (تومان)': m.netRealizedProfitOrLoss,
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'موجودی انبار');
  const stamp = todayJalali().replace(/\//g, '-');
  XLSX.writeFile(wb, `inventory-${stamp}.xlsx`);
}

export function exportTransactionsToExcel(
  items: { brand: Brand; tx: import('../types').Transaction }[],
): void {
  const rows = items.map(({ brand, tx }, index) => {
    const isSale = tx.type !== 'box_buy';
    const typeLabel =
      tx.type === 'box_buy' ? 'خرید باکس' : tx.type === 'box_sale' ? 'فروش باکس' : 'فروش پاکت';
    const profit = isSale ? tx.qty * (tx.unitPrice - tx.unitCost) : 0;
    return {
      'ردیف': index + 1,
      'برند': brand.name,
      'تاریخ': formatJalali(tx.date),
      'ساعت': tx.time,
      'نوع عملیات': typeLabel,
      'تعداد': tx.qty,
      'واحد': tx.type === 'pack_sale' ? 'پاکت' : 'باکس',
      'قیمت واحد (تومان)': tx.unitPrice,
      'مبلغ کل (تومان)': tx.qty * tx.unitPrice,
      'سود خالص (تومان)': isSale ? profit : '-',
      'توضیحات': tx.note || '-',
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'دفتر کل تراکنش‌ها');
  const stamp = todayJalali().replace(/\//g, '-');
  XLSX.writeFile(wb, `global-ledger-${stamp}.xlsx`);
}
