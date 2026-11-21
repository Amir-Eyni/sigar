import { create } from 'zustand';
import type {
  AppTheme,
  Brand,
  BrandInput,
  CartLine,
  Customer,
  CustomerPayment,
  Invoice,
  PaymentStatus,
  Transaction,
  UserRole,
  ViewState,
} from '../types';
import { cloneSampleBrands, newId } from '../lib/sampleData';
import { parseBackup } from '../lib/backup';
import { availablePackets } from '../lib/calculations';
import { nowTime, todayJalali } from '../lib/persianDate';
import {
  flushSave,
  loadPersistedState,
  scheduleSave,
  type PersistedState,
} from '../db/persistence';
import { brandsApi, customersApi, invoicesApi, transactionsApi, getToken } from '../api';

const STORAGE_KEY = 'sigar:state:v1';

interface PersistedStateSync {
  brands: Brand[];
  customers: Customer[];
  invoices: Invoice[];
  invoiceSeq: number;
  theme: AppTheme;
  sidebarCollapsed: boolean;
}

/** Synchronous best-effort read so first paint still shows real data. */
function readStoredSync(): Partial<PersistedStateSync> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.brands) || parsed.brands.length === 0) return {};
    const { brands, customers, invoices, invoiceSeq } = parseBackup(raw);
    return {
      brands,
      customers,
      invoices,
      invoiceSeq,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
    };
  } catch {
    return {};
  }
}

const stored = readStoredSync();

export interface Store {
  brands: Brand[];
  customers: Customer[];
  invoices: Invoice[];
  invoiceSeq: number;
  theme: AppTheme;
  userRole: UserRole;
  sidebarCollapsed: boolean;
  view: ViewState;
  /** True once the IndexedDB hydration pass has finished. */
  hydrated: boolean;

  setTheme: (theme: AppTheme) => void;
  setUserRole: (role: UserRole) => void;
  toggleTheme: () => void;
  toggleSidebar: () => void;
  setView: (view: ViewState) => void;

  addBrand: (input: BrandInput) => string;
  updateBrand: (id: string, input: BrandInput) => void;
  deleteBrand: (id: string) => void;

  addTransaction: (brandId: string, tx: Omit<Transaction, 'id'>) => void;
  deleteTransaction: (brandId: string, txId: string) => void;

  bulkUpdate: (
    updates: Array<
      Pick<
        Brand,
        'id' | 'boxBuyPrice' | 'boxSellPrice' | 'packetBuyPrice' | 'packetSellPrice'
      >
    >,
  ) => void;

  replaceAll: (
    brands: Brand[],
    customers?: Customer[],
    invoices?: Invoice[],
    invoiceSeq?: number,
  ) => void;
  resetSample: () => Promise<void> | void;

  /* ---- Phase 2: customers, invoices, POS ---- */
  addCustomer: (input: Omit<Customer, 'id' | 'payments'>) => string;
  updateCustomer: (id: string, input: Omit<Customer, 'id' | 'payments'>) => void;
  deleteCustomer: (id: string) => void;
  addCustomerPayment: (
    customerId: string,
    payment: Omit<CustomerPayment, 'id'>,
  ) => void;
  deleteCustomerPayment: (customerId: string, paymentId: string) => void;

  /**
   * Validates stock for every cart line, then writes the sale transactions and
   * the invoice in one state update. Returns an error message on failure.
   */
  checkout: (input: {
    lines: CartLine[];
    customerId: string | null;
    paymentStatus: PaymentStatus;
    discountAmount: number;
    paidAmount: number;
    note?: string;
  }) => { ok: boolean; error?: string; invoice?: Invoice };

  deleteInvoice: (invoiceId: string) => void;
  syncWithBackend?: () => Promise<{ ok: boolean; error?: string }>;
}

function collectState(s: Store): PersistedState {
  return {
    brands: s.brands,
    customers: s.customers,
    invoices: s.invoices,
    prefs: { theme: s.theme, sidebarCollapsed: s.sidebarCollapsed, role: s.userRole },
    invoiceSeq: s.invoiceSeq,
  };
}

export const useStore = create<Store>((set, get) => ({
  brands: stored.brands ?? cloneSampleBrands(),
  customers: stored.customers ?? [],
  invoices: stored.invoices ?? [],
  invoiceSeq: stored.invoiceSeq ?? 0,
  theme: stored.theme ?? 'dark',
  userRole: 'ADMIN',
  sidebarCollapsed: stored.sidebarCollapsed ?? false,
  view: { name: 'overview_grid' },
  hydrated: false,

  setTheme: (theme) => set({ theme }),
  setUserRole: (userRole) => set({ userRole }),
  toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setView: (view) => set({ view }),

  addBrand: (input) => {
    const id = newId('brand');
    set((s) => ({
      brands: [...s.brands, { ...input, id, transactions: [] }],
    }));
    return id;
  },

  updateBrand: (id, input) =>
    set((s) => ({
      brands: s.brands.map((b) => (b.id === id ? { ...b, ...input } : b)),
    })),

  deleteBrand: (id) =>
    set((s) => ({
      brands: s.brands.filter((b) => b.id !== id),
      view: s.view.name === 'brand' && s.view.brandId === id ? { name: 'overview_grid' } : s.view,
    })),

  addTransaction: (brandId, tx) =>
    set((s) => ({
      brands: s.brands.map((b) =>
        b.id === brandId
          ? { ...b, transactions: [...b.transactions, { ...tx, id: newId('tx') }] }
          : b,
      ),
    })),

  deleteTransaction: (brandId, txId) =>
    set((s) => ({
      brands: s.brands.map((b) =>
        b.id === brandId
          ? { ...b, transactions: b.transactions.filter((t) => t.id !== txId) }
          : b,
      ),
    })),

  bulkUpdate: (updates) =>
    set((s) => {
      const map = new Map(updates.map((u) => [u.id, u]));
      return {
        brands: s.brands.map((b) => {
          const patch = map.get(b.id);
          return patch ? { ...b, ...patch } : b;
        }),
      };
    }),

  replaceAll: (brands, customers = [], invoices = [], invoiceSeq) =>
    set({
      brands,
      customers,
      invoices,
      invoiceSeq:
        typeof invoiceSeq === 'number'
          ? invoiceSeq
          : invoices.length > 0
            ? Math.max(...invoices.map((i) => i.invoiceNumber), 0)
            : 0,
      view: { name: 'overview_grid' },
    }),

  resetSample: async () => {
    const sampleBrands = cloneSampleBrands();
    set({
      brands: sampleBrands,
      customers: [],
      invoices: [],
      invoiceSeq: 0,
      view: { name: 'overview_grid' },
    });
    flushSave();

    try {
      await brandsApi.resetSample();
      await get().syncWithBackend?.();
    } catch (err) {
      console.warn('Backend reset skipped or offline, Dexie reset successfully:', err);
    }
  },

  /* ---- Phase 2 ---- */

  addCustomer: (input) => {
    const id = newId('cust');
    set((s) => ({ customers: [...s.customers, { ...input, id, payments: [] }] }));
    return id;
  },

  updateCustomer: (id, input) =>
    set((s) => ({
      customers: s.customers.map((c) => (c.id === id ? { ...c, ...input } : c)),
    })),

  deleteCustomer: (id) =>
    set((s) => ({
      customers: s.customers.filter((c) => c.id !== id),
      invoices: s.invoices.map((inv) =>
        inv.customerId === id ? { ...inv, customerId: null } : inv,
      ),
    })),

  addCustomerPayment: (customerId, payment) =>
    set((s) => ({
      customers: s.customers.map((c) =>
        c.id === customerId
          ? { ...c, payments: [...c.payments, { ...payment, id: newId('pay') }] }
          : c,
      ),
    })),

  deleteCustomerPayment: (customerId, paymentId) =>
    set((s) => ({
      customers: s.customers.map((c) =>
        c.id === customerId
          ? { ...c, payments: c.payments.filter((p) => p.id !== paymentId) }
          : c,
      ),
    })),

  checkout: ({ lines, customerId, paymentStatus, discountAmount, paidAmount, note }) => {
    const state = get();
    if (lines.length === 0) return { ok: false, error: 'سبد خرید خالی است.' };

    if ((paymentStatus === 'CREDIT_DEBT' || paymentStatus === 'PARTIAL') && !customerId) {
      return { ok: false, error: 'برای ثبت فروش نسیه یا اقساطی، انتخاب مشتری الزامی است.' };
    }

    // --- validate stock for every line before touching state ---
    const demand = new Map<string, number>(); // brandId -> packets demanded
    for (const line of lines) {
      const brand = state.brands.find((b) => b.id === line.brandId);
      if (!brand) return { ok: false, error: 'یکی از برندهای سبد خرید دیگر وجود ندارد.' };
      if (line.qty <= 0) return { ok: false, error: 'تعداد هر قلم باید بزرگ‌تر از صفر باشد.' };
      const packets =
        line.saleType === 'BOX' ? line.qty * Math.max(1, brand.packetsPerBox) : line.qty;
      demand.set(brand.id, (demand.get(brand.id) ?? 0) + packets);
    }
    for (const [brandId, needed] of demand) {
      const brand = state.brands.find((b) => b.id === brandId)!;
      const have = availablePackets(brand);
      if (needed > have) {
        return {
          ok: false,
          error: `موجودی «${brand.name}» کافی نیست (درخواستی: ${needed} پاکت، موجود: ${have} پاکت).`,
        };
      }
    }

    // --- build transactions + invoice ---
    const date = todayJalali();
    const time = nowTime();
    const invoiceNumber = state.invoiceSeq + 1;
    const customer = customerId
      ? state.customers.find((c) => c.id === customerId)
      : undefined;

    const transactionsByBrand = new Map<string, Transaction[]>();
    const invoiceItems = lines.map((line) => {
      const brand = state.brands.find((b) => b.id === line.brandId)!;
      const tx: Transaction = {
        id: newId('tx'),
        type: line.saleType === 'BOX' ? 'box_sale' : 'pack_sale',
        qty: line.qty,
        date,
        time,
        unitPrice: line.unitPrice,
        unitCost: line.unitCost,
        note: note?.trim() ? `فاکتور #${invoiceNumber} — ${note.trim()}` : `فاکتور #${invoiceNumber}`,
      };
      const list = transactionsByBrand.get(brand.id);
      if (list) list.push(tx);
      else transactionsByBrand.set(brand.id, [tx]);
      return {
        brandId: brand.id,
        brandName: brand.name,
        saleType: line.saleType,
        qty: line.qty,
        unitPrice: line.unitPrice,
        unitCost: line.unitCost,
      };
    });

    const gross = lines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
    const discount = Math.min(Math.max(0, discountAmount), gross);
    const totalPayable = gross - discount;

    if (paymentStatus === 'PARTIAL') {
      if (paidAmount < 0 || paidAmount > totalPayable) {
        return {
          ok: false,
          error: 'مبلغ پرداخت نقدی در فروش اقساطی باید بین ۰ تا مبلغ کل فاکتور باشد.',
        };
      }
    }

    const grossProfit = lines.reduce(
      (sum, l) => sum + l.qty * (l.unitPrice - l.unitCost),
      0,
    );

    const invoice: Invoice = {
      id: newId('inv'),
      invoiceNumber,
      customerId: customer?.id ?? null,
      customerName: customer?.shopName || customer?.fullName || '',
      date,
      time,
      paymentStatus,
      items: invoiceItems,
      discountAmount: discount,
      paidAmount:
        paymentStatus === 'PARTIAL'
          ? Math.min(Math.max(0, paidAmount), totalPayable)
          : paymentStatus === 'PAID_CASH' || paymentStatus === 'PAID_POS'
            ? totalPayable
            : 0,
      totalPayable,
      netInvoiceProfit: grossProfit - discount,
    };

    set((s) => ({
      brands: s.brands.map((b) => {
        const txs = transactionsByBrand.get(b.id);
        return txs ? { ...b, transactions: [...b.transactions, ...txs] } : b;
      }),
      invoices: [...s.invoices, invoice],
      invoiceSeq: state.invoiceSeq + 1,
      view: s.view,
    }));

    return { ok: true, invoice };
  },

  deleteInvoice: (invoiceId) =>
    set((s) => {
      const invoice = s.invoices.find((i) => i.id === invoiceId);
      if (!invoice) return {};
      // Roll back: drop every transaction this invoice created. The marker is
      // anchored with a non-digit so "#1" never matches "#12".
      const marker = new RegExp(`فاکتور #${invoice.invoiceNumber}(?!\\d)`);
      return {
        invoices: s.invoices.filter((i) => i.id !== invoiceId),
        brands: s.brands.map((b) => ({
          ...b,
          transactions: b.transactions.filter((t) => !marker.test(t.note)),
        })),
      };
    }),

  syncWithBackend: async () => {
    try {
      const token = getToken();
      if (!token) return { ok: false, error: 'Not authenticated' };

      const [backendBrands, backendCustomers, backendInvoices, backendTxs] = await Promise.all([
        brandsApi.getAll(),
        customersApi.getAll(),
        invoicesApi.getAll(),
        transactionsApi.getAll(),
      ]);

      const txMap = new Map<string, Transaction[]>();
      for (const t of backendTxs) {
        const item: Transaction = {
          id: t.id,
          type: t.type as any,
          qty: t.qty,
          date: t.jalaliDate,
          time: t.time || '12:00',
          unitPrice: t.unitPrice,
          unitCost: t.unitCost,
          note: t.note || '',
        };
        const list = txMap.get(t.brandId);
        if (list) list.push(item);
        else txMap.set(t.brandId, [item]);
      }

      const brands: Brand[] = backendBrands.map((b) => ({
        id: b.id,
        name: b.name,
        color: (b.color as any) || 'rose',
        packetsPerBox: b.packetsPerBox,
        boxBuyPrice: b.boxBuyPrice,
        boxSellPrice: b.boxSellPrice,
        packetBuyPrice: b.packBuyPrice,
        packetSellPrice: b.packSellPrice,
        barcodeBox: b.barcodeBox || undefined,
        barcodePack: b.barcodePack || undefined,
        minBoxAlertThreshold: b.minBoxAlertThreshold ?? undefined,
        transactions: txMap.get(b.id) || [],
      }));

      const customers: Customer[] = backendCustomers.map((c) => ({
        id: c.id,
        fullName: c.fullName,
        shopName: c.shopName || undefined,
        phone: c.phone || undefined,
        dueDate: c.dueDate || undefined,
        note: c.note || undefined,
        payments: (c.payments || []).map((p: any) => ({
          id: p.id,
          amount: p.amount,
          date: p.jalaliDate,
          time: p.time || undefined,
          note: p.note || undefined,
        })),
      }));

      const invoices: Invoice[] = backendInvoices.map((inv) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        customerId: inv.customerId,
        customerName: inv.customerName || (inv.customer ? inv.customer.fullName : ''),
        date: inv.jalaliDate,
        time: inv.time,
        paymentStatus: inv.paymentStatus as any,
        items: (inv.items || []).map((it: any) => ({
          brandId: it.brandId,
          brandName: it.brandName,
          saleType: it.saleType,
          qty: it.qty,
          unitPrice: it.unitPrice,
          unitCost: it.unitCost,
        })),
        discountAmount: inv.discount || 0,
        paidAmount: inv.paidAmount || 0,
        totalPayable: inv.totalAmount,
        netInvoiceProfit: inv.netInvoiceProfit || 0,
      }));

      const maxInvoiceSeq = invoices.reduce((max, i) => Math.max(max, i.invoiceNumber), 0);

      set((s) => ({
        brands: brands.length > 0 ? brands : s.brands,
        customers: backendCustomers.length > 0 ? customers : s.customers,
        invoices: invoices.length > 0 ? invoices : s.invoices,
        invoiceSeq: Math.max(s.invoiceSeq, maxInvoiceSeq),
      }));

      return { ok: true };
    } catch (err: any) {
      console.warn('Backend sync failed, using offline Dexie cache:', err);
      return { ok: false, error: err.message };
    }
  },
}));

/* ------------------------------------------------------------------ */
/* Hydration + persistence                                             */
/* ------------------------------------------------------------------ */

let hydrated = false;

/** Loads IndexedDB (with localStorage migration) and swaps it into the store. */
export async function hydrateStore(): Promise<void> {
  if (hydrated) return;
  hydrated = true;
  try {
    const persisted = await loadPersistedState();
    if (!persisted) {
      useStore.setState({ hydrated: true });
      return;
    }
    useStore.setState({
      brands: persisted.brands,
      customers: persisted.customers,
      invoices: persisted.invoices,
      invoiceSeq: persisted.invoiceSeq,
      theme: persisted.prefs.theme,
      userRole: persisted.prefs.role ?? 'ADMIN',
      sidebarCollapsed: persisted.prefs.sidebarCollapsed,
      hydrated: true,
    });
  } catch {
    useStore.setState({ hydrated: true });
  }
}

if (typeof window !== 'undefined') {
  let lastSnapshot = '';
  useStore.subscribe((state) => {
    if (!state.hydrated) return;
    const snapshot = JSON.stringify([
      state.brands,
      state.customers,
      state.invoices,
      state.invoiceSeq,
      state.theme,
      state.userRole,
      state.sidebarCollapsed,
    ]);
    if (snapshot === lastSnapshot) return;
    lastSnapshot = snapshot;
    scheduleSave(collectState(state));
  });

  window.addEventListener('pagehide', flushSave);
  window.addEventListener('beforeunload', flushSave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushSave();
  });
}

export const STORAGE_INFO_KEY = STORAGE_KEY;
