import type { Brand, Customer, Invoice, TxType } from '../types';
import { LOW_STOCK_THRESHOLD } from './constants';

export interface BrandMetrics {
  totalBoxesBought: number;
  boxesSold: number;
  packetsSold: number;
  totalPacketsBought: number;
  totalPacketsSoldAll: number;
  remainingTotalPackets: number;
  remainingFullBoxes: number;
  remainingLoosePackets: number;
  profitPerBox: number;
  lossPerBox: number;
  profitPerPack: number;
  lossPerPack: number;
  totalPurchaseCost: number;
  totalSalesRevenue: number;
  costOfGoodsSold: number;
  netRealizedProfitOrLoss: number;
  /** Current value of the remaining stock, priced at the pack buy price. */
  inventoryValue: number;
  /** Remaining stock as a percentage of everything ever purchased. */
  stockPercent: number;
  isLowStock: boolean;
  salesCount: number;
  lastSaleDate: string | null;
}

function sumQty(brand: Brand, type: TxType): number {
  let total = 0;
  for (const tx of brand.transactions) {
    if (tx.type === type) total += tx.qty;
  }
  return total;
}

/**
 * Single source of truth: every counter is derived from the transaction log,
 * so deleting a transaction automatically rolls the stock back.
 *
 * Formulas follow the "golden rules" of opencode.md verbatim.
 */
export function getBrandMetrics(brand: Brand): BrandMetrics {
  const packetsPerBox = Math.max(1, brand.packetsPerBox);

  const totalBoxesBought = sumQty(brand, 'box_buy');
  const boxesSold = sumQty(brand, 'box_sale');
  const packetsSold = sumQty(brand, 'pack_sale');

  const totalPacketsBought = totalBoxesBought * packetsPerBox;
  const totalPacketsSoldAll = boxesSold * packetsPerBox + packetsSold;
  const remainingTotalPackets = Math.max(0, totalPacketsBought - totalPacketsSoldAll);
  const remainingFullBoxes = Math.floor(remainingTotalPackets / packetsPerBox);
  const remainingLoosePackets = remainingTotalPackets % packetsPerBox;

  const profitPerBox = Math.max(0, brand.boxSellPrice - brand.boxBuyPrice);
  const lossPerBox = Math.max(0, brand.boxBuyPrice - brand.boxSellPrice);
  const profitPerPack = Math.max(0, brand.packetSellPrice - brand.packetBuyPrice);
  const lossPerPack = Math.max(0, brand.packetBuyPrice - brand.packetSellPrice);

  const totalPurchaseCost = totalBoxesBought * brand.boxBuyPrice;
  const totalSalesRevenue =
    boxesSold * brand.boxSellPrice + packetsSold * brand.packetSellPrice;
  const costOfGoodsSold =
    boxesSold * brand.boxBuyPrice + packetsSold * brand.packetBuyPrice;
  const netRealizedProfitOrLoss = totalSalesRevenue - costOfGoodsSold;

  const packBuy =
    brand.packetBuyPrice > 0 ? brand.packetBuyPrice : brand.boxBuyPrice / packetsPerBox;
  const inventoryValue = remainingTotalPackets * packBuy;

  const stockPercent =
    totalPacketsBought > 0 ? (remainingTotalPackets / totalPacketsBought) * 100 : 0;

  const sales = brand.transactions.filter((t) => t.type !== 'box_buy');
  const lastSaleDate = sales.length
    ? sales.map((t) => t.date).sort((a, b) => a.localeCompare(b))[sales.length - 1]
    : null;

  const lowStockThreshold = brand.minBoxAlertThreshold ?? LOW_STOCK_THRESHOLD;

  return {
    totalBoxesBought,
    boxesSold,
    packetsSold,
    totalPacketsBought,
    totalPacketsSoldAll,
    remainingTotalPackets,
    remainingFullBoxes,
    remainingLoosePackets,
    profitPerBox,
    lossPerBox,
    profitPerPack,
    lossPerPack,
    totalPurchaseCost,
    totalSalesRevenue,
    costOfGoodsSold,
    netRealizedProfitOrLoss,
    inventoryValue,
    stockPercent: Math.min(100, Math.max(0, stockPercent)),
    isLowStock: remainingFullBoxes < lowStockThreshold,
    salesCount: sales.length,
    lastSaleDate,
  };
}

export interface PortfolioMetrics {
  brandCount: number;
  totalBoxesBought: number;
  boxesSold: number;
  packetsSold: number;
  remainingFullBoxes: number;
  remainingLoosePackets: number;
  remainingTotalPackets: number;
  totalPurchaseCost: number;
  totalSalesRevenue: number;
  costOfGoodsSold: number;
  netRealizedProfitOrLoss: number;
  totalProfit: number;
  totalLoss: number;
  inventoryValue: number;
  lowStockCount: number;
}

export function getPortfolioMetrics(brands: Brand[]): PortfolioMetrics {
  const result: PortfolioMetrics = {
    brandCount: brands.length,
    totalBoxesBought: 0,
    boxesSold: 0,
    packetsSold: 0,
    remainingFullBoxes: 0,
    remainingLoosePackets: 0,
    remainingTotalPackets: 0,
    totalPurchaseCost: 0,
    totalSalesRevenue: 0,
    costOfGoodsSold: 0,
    netRealizedProfitOrLoss: 0,
    totalProfit: 0,
    totalLoss: 0,
    inventoryValue: 0,
    lowStockCount: 0,
  };

  for (const brand of brands) {
    const m = getBrandMetrics(brand);
    result.totalBoxesBought += m.totalBoxesBought;
    result.boxesSold += m.boxesSold;
    result.packetsSold += m.packetsSold;
    result.remainingFullBoxes += m.remainingFullBoxes;
    result.remainingLoosePackets += m.remainingLoosePackets;
    result.remainingTotalPackets += m.remainingTotalPackets;
    result.totalPurchaseCost += m.totalPurchaseCost;
    result.totalSalesRevenue += m.totalSalesRevenue;
    result.costOfGoodsSold += m.costOfGoodsSold;
    result.netRealizedProfitOrLoss += m.netRealizedProfitOrLoss;
    result.inventoryValue += m.inventoryValue;
    if (m.netRealizedProfitOrLoss >= 0) result.totalProfit += m.netRealizedProfitOrLoss;
    else result.totalLoss += Math.abs(m.netRealizedProfitOrLoss);
    if (m.isLowStock) result.lowStockCount += 1;
  }

  return result;
}

/** How many packets a proposed sale would consume. */
export function salePacketsNeeded(
  type: TxType,
  qty: number,
  packetsPerBox: number,
): number {
  if (type === 'box_sale') return qty * Math.max(1, packetsPerBox);
  if (type === 'pack_sale') return qty;
  return 0;
}

/** Available packets for a brand (used to block overselling). */
export function availablePackets(brand: Brand): number {
  return getBrandMetrics(brand).remainingTotalPackets;
}

export function marginPercent(revenue: number, cost: number): number {
  if (revenue <= 0) return 0;
  return ((revenue - cost) / revenue) * 100;
}

/* ------------------------------------------------------------------ */
/* Phase 2 — customer credit ledger (MOD_203)                          */
/* ------------------------------------------------------------------ */

/** Amount still owed on one invoice (0 for fully paid invoices). */
export function invoiceOutstanding(invoice: Invoice): number {
  if (invoice.paymentStatus === 'CREDIT_DEBT') return invoice.totalPayable;
  if (invoice.paymentStatus === 'PARTIAL') {
    return Math.max(0, invoice.totalPayable - invoice.paidAmount);
  }
  return 0;
}

export interface CustomerDebt {
  /** Open invoice balance. */
  invoicedDebt: number;
  /** Sum of recorded repayments. */
  paidTotal: number;
  /** Net balance: invoicedDebt - paidTotal (never negative). */
  totalDebt: number;
  openInvoiceCount: number;
  lastTransactionDate: string | null;
}

/**
 * Derives a customer's balance from the invoice log and their repayment
 * history — the same single-source-of-truth rule used for stock.
 */
export function getCustomerDebt(
  customer: Customer,
  invoices: Invoice[],
): CustomerDebt {
  let invoicedDebt = 0;
  let openInvoiceCount = 0;
  let lastTransactionDate: string | null = null;

  for (const invoice of invoices) {
    if (invoice.customerId !== customer.id) continue;
    const outstanding = invoiceOutstanding(invoice);
    if (outstanding > 0) {
      invoicedDebt += outstanding;
      openInvoiceCount += 1;
    }
    if (!lastTransactionDate || invoice.date > lastTransactionDate) {
      lastTransactionDate = invoice.date;
    }
  }

  let paidTotal = 0;
  for (const payment of customer.payments) {
    paidTotal += payment.amount;
    if (!lastTransactionDate || payment.date > lastTransactionDate) {
      lastTransactionDate = payment.date;
    }
  }

  return {
    invoicedDebt,
    paidTotal,
    totalDebt: Math.max(0, invoicedDebt - paidTotal),
    openInvoiceCount,
    lastTransactionDate,
  };
}
