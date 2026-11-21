export type ThemeKey = 'amber' | 'rose' | 'blue' | 'emerald' | 'purple' | 'slate';

export type TxType = 'box_buy' | 'box_sale' | 'pack_sale';

export type AppTheme = 'dark' | 'light';

export interface Transaction {
  id: string;
  type: TxType;
  qty: number;
  /** Jalali date, ASCII digits, zero padded: YYYY/MM/DD */
  date: string;
  /** 24h time, zero padded: HH:mm */
  time: string;
  unitPrice: number;
  unitCost: number;
  note: string;
}

export interface Brand {
  id: string;
  name: string;
  color: ThemeKey;
  packetsPerBox: number;
  boxBuyPrice: number;
  boxSellPrice: number;
  packetBuyPrice: number;
  packetSellPrice: number;
  /** EAN-13 barcode printed on the outer carton (Phase 2). */
  barcodeBox: string;
  /** EAN-13 barcode printed on a single pack (Phase 2). */
  barcodePack: string;
  /** Custom low-stock alert threshold for this brand; falls back to the global one. */
  minBoxAlertThreshold?: number;
  transactions: Transaction[];
}

export type BrandInput = Omit<Brand, 'id' | 'transactions'>;

/* ------------------------------------------------------------------ */
/* Phase 2 — POS, invoices, customers                                  */
/* ------------------------------------------------------------------ */

export type UserRole = 'ADMIN' | 'CASHIER' | 'WAREHOUSE';

export type PaymentStatus = 'PAID_CASH' | 'PAID_POS' | 'CREDIT_DEBT' | 'PARTIAL';

export type SaleType = 'BOX' | 'PACK';

export interface InvoiceItem {
  brandId: string;
  brandName: string;
  saleType: SaleType;
  qty: number;
  unitPrice: number;
  unitCost: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: number;
  customerId: string | null;
  customerName: string;
  /** Jalali date, ASCII digits: YYYY/MM/DD */
  date: string;
  time: string;
  paymentStatus: PaymentStatus;
  items: InvoiceItem[];
  discountAmount: number;
  /** Cash already collected for PARTIAL invoices. */
  paidAmount: number;
  totalPayable: number;
  netInvoiceProfit: number;
}

export interface CustomerPayment {
  id: string;
  amount: number;
  date: string;
  time: string;
  note: string;
}

export interface Customer {
  id: string;
  fullName: string;
  phone: string;
  shopName: string;
  /** Jalali settlement due date (optional). */
  dueDate: string;
  payments: CustomerPayment[];
}

/** One line of the POS cart before checkout. */
export interface CartLine {
  id: string;
  brandId: string;
  saleType: SaleType;
  qty: number;
  unitPrice: number;
  unitCost: number;
}

export type ViewName =
  | 'overview_grid'
  | 'overview_table'
  | 'pos'
  | 'customers'
  | 'analytics'
  | 'warehouses'
  | 'telegram'
  | 'bulk_edit'
  | 'all_transactions'
  | 'invoices'
  | 'roadmap'
  | 'backup'
  | 'brand';

export interface ViewState {
  name: ViewName;
  brandId?: string;
}

/* ------------------------------------------------------------------ */
/* Phase 4 — Multi-Warehouse, BI Analytics, Telegram Bot               */
/* ------------------------------------------------------------------ */

export interface Warehouse {
  id: string;
  name: string;
  code: string;
  location?: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt?: string;
  totalBoxes?: number;
  totalPacks?: number;
  totalInventoryValue?: number;
  brandsStock?: Array<{
    brandId: string;
    brandName: string;
    color: string;
    boxes: number;
    packs: number;
    totalPackets: number;
    inventoryValue: number;
  }>;
}

export interface StockTransfer {
  id: string;
  transferNumber: number;
  fromWarehouseId: string;
  fromWarehouse?: { id: string; name: string; code: string };
  toWarehouseId: string;
  toWarehouse?: { id: string; name: string; code: string };
  brandId: string;
  brand?: { id: string; name: string; color: string };
  saleType: SaleType;
  qty: number;
  totalPackets: number;
  unitCostPerPacket: number;
  jalaliDate: string;
  time: string;
  note?: string;
  createdAt?: string;
}

export interface BotSetting {
  botTokenMasked?: string;
  hasToken: boolean;
  adminChatId?: string;
  enableDailyReport: boolean;
  enableLowStockAlert: boolean;
  enableCreditAlert: boolean;
  dailyReportHour: number;
}

export interface BiOverviewData {
  dailyTimeSeries: Array<{
    date: string;
    revenue: number;
    cost: number;
    profit: number;
    boxesSold: number;
    packsSold: number;
    txCount: number;
  }>;
  paymentMethods: Record<string, { count: number; totalAmount: number; paidAmount: number }>;
  abcClassification: Array<{
    brandId: string;
    brandName: string;
    color: string;
    packetsPerBox: number;
    revenue: number;
    profit: number;
    marginPercent: number;
    soldBoxes: number;
    soldPacks: number;
    totalPacketsInStock: number;
    inventoryCost: number;
    shareOfTotal: number;
    cumulativeShare: number;
    category: 'A' | 'B' | 'C';
  }>;
  smartReorderAndDeadStock: Array<{
    brandId: string;
    brandName: string;
    color: string;
    remainingBoxes: number;
    remainingPacks: number;
    totalStockPackets: number;
    dailyBurnRate: number;
    estimatedDaysLeft: number | null;
    recommendedOrderBoxes: number;
    capitalTiedUp: number;
    isDeadStock: boolean;
  }>;
  warehouseDistribution: Array<{
    id: string;
    name: string;
    code: string;
    isDefault: boolean;
    boxes: number;
    packs: number;
    value: number;
    sharePercent: number;
  }>;
  topDebtors: Array<{
    id: string;
    fullName: string;
    shopName?: string;
    phone?: string;
    dueDate?: string;
    openDebt: number;
  }>;
  totalInventoryValue: number;
}

export interface BackupPayload {
  schemaVersion: string;
  app: string;
  exportedAt: string;
  brands: Brand[];
  customers?: Customer[];
  invoices?: Invoice[];
  invoiceSeq?: number;
}
