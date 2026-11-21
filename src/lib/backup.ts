import type {
  BackupPayload,
  Brand,
  Customer,
  CustomerPayment,
  Invoice,
  InvoiceItem,
  PaymentStatus,
  SaleType,
  ThemeKey,
  Transaction,
  TxType,
} from '../types';
import { PAYMENT_STATUS_KEYS, THEME_KEYS, TX_TYPE_KEYS } from './constants';
import { normalizeDate, normalizeTime, todayJalali } from './persianDate';
import { safeInt } from './format';
import { newId } from './sampleData';

export const BACKUP_SCHEMA_VERSION = '2.0.0';

export function buildBackup(
  brands: Brand[],
  customers: Customer[] = [],
  invoices: Invoice[] = [],
  invoiceSeq = 0,
): BackupPayload {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    app: 'sigar-accounting',
    exportedAt: new Date().toISOString(),
    brands,
    customers,
    invoices,
    invoiceSeq,
  };
}

function asTheme(value: unknown): ThemeKey {
  return THEME_KEYS.includes(value as ThemeKey) ? (value as ThemeKey) : 'slate';
}

function asTxType(value: unknown): TxType | null {
  return TX_TYPE_KEYS.includes(value as TxType) ? (value as TxType) : null;
}

function asPaymentStatus(value: unknown): PaymentStatus {
  return PAYMENT_STATUS_KEYS.includes(value as PaymentStatus)
    ? (value as PaymentStatus)
    : 'PAID_CASH';
}

function asSaleType(value: unknown): SaleType {
  return value === 'PACK' ? 'PACK' : 'BOX';
}

export interface ParsedBackup {
  brands: Brand[];
  customers: Customer[];
  invoices: Invoice[];
  invoiceSeq: number;
  warnings: string[];
}

/**
 * Defensive import: validates every field, converts Persian digits, drops
 * malformed rows and reports how many were dropped. Never trusts the file.
 * Backward compatible with older backups containing only brands.
 */
export function parseBackup(text: string | unknown): ParsedBackup {
  let raw: unknown;
  if (typeof text === 'string') {
    try {
      raw = JSON.parse(text);
    } catch {
      throw new Error('فایل انتخاب‌شده یک JSON معتبر نیست.');
    }
  } else if (text && typeof text === 'object') {
    raw = text;
  } else {
    throw new Error('فایل انتخاب‌شده یک JSON معتبر نیست.');
  }

  const candidate = raw as Record<string, unknown> | unknown[];
  const list = Array.isArray(candidate)
    ? candidate
    : candidate && Array.isArray((candidate as { brands?: unknown }).brands)
      ? ((candidate as { brands: unknown[] }).brands)
      : null;

  if (!list) {
    throw new Error('ساختار فایل معتبر نیست: آرایه «brands» پیدا نشد.');
  }
  if (list.length === 0) {
    throw new Error('فایل پشتیبان هیچ برندی ندارد.');
  }

  const warnings: string[] = [];
  const brands: Brand[] = [];

  list.forEach((item, index) => {
    const source = item as Record<string, unknown>;
    const name = typeof source?.name === 'string' ? source.name.trim() : '';
    if (!name) {
      warnings.push(`ردیف ${index + 1}: نام برند خالی بود و نادیده گرفته شد.`);
      return;
    }

    const transactions: Transaction[] = [];
    const txList = Array.isArray(source.transactions) ? source.transactions : [];
    txList.forEach((rawTx) => {
      const tx = rawTx as Record<string, unknown>;
      const type = asTxType(tx?.type);
      const date = normalizeDate(String(tx?.date ?? ''));
      const time = normalizeTime(String(tx?.time ?? ''));
      const qty = safeInt(tx?.qty, 0, 1_000_000);

      if (!type || !date || !time || qty <= 0) {
        warnings.push(`«${name}»: یک تراکنش نامعتبر حذف شد.`);
        return;
      }

      transactions.push({
        id: typeof tx.id === 'string' && tx.id ? tx.id : newId('tx'),
        type,
        qty,
        date,
        time,
        unitPrice: safeInt(tx.unitPrice, 0),
        unitCost: safeInt(tx.unitCost, 0),
        note: typeof tx.note === 'string' ? tx.note.slice(0, 500) : '',
      });
    });

    brands.push({
      id: typeof source.id === 'string' && source.id ? source.id : newId('brand'),
      name,
      color: asTheme(source.color),
      packetsPerBox: Math.min(50, Math.max(1, safeInt(source.packetsPerBox, 10))),
      boxBuyPrice: safeInt(source.boxBuyPrice, 0),
      boxSellPrice: safeInt(source.boxSellPrice, 0),
      packetBuyPrice: safeInt(source.packetBuyPrice, 0),
      packetSellPrice: safeInt(source.packetSellPrice, 0),
      barcodeBox: typeof source.barcodeBox === 'string' ? source.barcodeBox.trim().slice(0, 32) : '',
      barcodePack:
        typeof source.barcodePack === 'string' ? source.barcodePack.trim().slice(0, 32) : '',
      minBoxAlertThreshold:
        typeof source.minBoxAlertThreshold === 'number' && source.minBoxAlertThreshold >= 0
          ? Math.min(1000, Math.round(source.minBoxAlertThreshold))
          : undefined,
      transactions,
    });
  });

  if (brands.length === 0) {
    throw new Error('هیچ برند معتبری در فایل پیدا نشد.');
  }

  // --- Parse Customers (optional, for Phase 2 data) ---
  const customers: Customer[] = [];
  const rawCustomers =
    !Array.isArray(candidate) && Array.isArray(candidate?.customers)
      ? candidate.customers
      : [];

  rawCustomers.forEach((item, index) => {
    const src = item as Record<string, unknown>;
    const fullName = typeof src?.fullName === 'string' ? src.fullName.trim() : '';
    const shopName = typeof src?.shopName === 'string' ? src.shopName.trim() : '';
    const phone = typeof src?.phone === 'string' ? src.phone.trim() : '';
    const dueDate = typeof src?.dueDate === 'string' ? (normalizeDate(src.dueDate) ?? src.dueDate.trim()) : '';

    if (!fullName && !shopName) {
      warnings.push(`مشتری ردیف ${index + 1}: نام مشتری یا فروشگاه خالی بود و نادیده گرفته شد.`);
      return;
    }

    const payments: CustomerPayment[] = [];
    const rawPayments = Array.isArray(src?.payments) ? src.payments : [];
    rawPayments.forEach((p) => {
      const pay = p as Record<string, unknown>;
      const amount = safeInt(pay?.amount, 0);
      const date = normalizeDate(String(pay?.date ?? '')) ?? todayJalali();
      const time = normalizeTime(String(pay?.time ?? '')) ?? '00:00';
      if (amount <= 0) return;
      payments.push({
        id: typeof pay?.id === 'string' && pay.id ? pay.id : newId('pay'),
        amount,
        date,
        time,
        note: typeof pay?.note === 'string' ? pay.note.slice(0, 500) : '',
      });
    });

    customers.push({
      id: typeof src?.id === 'string' && src.id ? src.id : newId('cust'),
      fullName,
      phone,
      shopName,
      dueDate,
      payments,
    });
  });

  // --- Parse Invoices (optional, for Phase 2 data) ---
  const invoices: Invoice[] = [];
  const rawInvoices =
    !Array.isArray(candidate) && Array.isArray(candidate?.invoices)
      ? candidate.invoices
      : [];

  rawInvoices.forEach((item, index) => {
    const src = item as Record<string, unknown>;
    const invoiceNumber = safeInt(src?.invoiceNumber, 0);
    const date = normalizeDate(String(src?.date ?? ''));
    const time = normalizeTime(String(src?.time ?? '')) ?? '00:00';

    if (!date || invoiceNumber <= 0) {
      warnings.push(`فاکتور ردیف ${index + 1}: تاریخ یا شماره فاکتور نامعتبر بود و نادیده گرفته شد.`);
      return;
    }

    const items: InvoiceItem[] = [];
    const rawItems = Array.isArray(src?.items) ? src.items : [];
    rawItems.forEach((it) => {
      const itemSrc = it as Record<string, unknown>;
      const brandId = typeof itemSrc?.brandId === 'string' ? itemSrc.brandId : '';
      const brandName = typeof itemSrc?.brandName === 'string' ? itemSrc.brandName : '';
      const saleType = asSaleType(itemSrc?.saleType);
      const qty = safeInt(itemSrc?.qty, 0);
      const unitPrice = safeInt(itemSrc?.unitPrice, 0);
      const unitCost = safeInt(itemSrc?.unitCost, 0);
      if (!brandId || qty <= 0) return;
      items.push({
        brandId,
        brandName,
        saleType,
        qty,
        unitPrice,
        unitCost,
      });
    });

    if (items.length === 0) {
      warnings.push(`فاکتور #${invoiceNumber}: هیچ ردیف کالایی نداشت و نادیده گرفته شد.`);
      return;
    }

    const paymentStatus = asPaymentStatus(src?.paymentStatus);
    const discountAmount = safeInt(src?.discountAmount, 0);
    const totalPayable = safeInt(src?.totalPayable, 0);
    const paidAmount = safeInt(src?.paidAmount, 0);
    const netInvoiceProfit = typeof src?.netInvoiceProfit === 'number' ? src.netInvoiceProfit : 0;
    const customerId = typeof src?.customerId === 'string' && src.customerId ? src.customerId : null;
    const customerName = typeof src?.customerName === 'string' ? src.customerName : '';

    invoices.push({
      id: typeof src?.id === 'string' && src.id ? src.id : newId('inv'),
      invoiceNumber,
      customerId,
      customerName,
      date,
      time,
      paymentStatus,
      items,
      discountAmount,
      paidAmount,
      totalPayable,
      netInvoiceProfit,
    });
  });

  // --- Calculate or retrieve invoiceSeq ---
  let invoiceSeq = 0;
  if (!Array.isArray(candidate) && typeof candidate?.invoiceSeq === 'number') {
    invoiceSeq = safeInt(candidate.invoiceSeq, 0);
  } else if (invoices.length > 0) {
    invoiceSeq = Math.max(...invoices.map((inv) => inv.invoiceNumber), 0);
  }

  return { brands, customers, invoices, invoiceSeq, warnings };
}
