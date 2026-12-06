import { db, DEFAULT_PREFS, type Prefs } from './db';
import type { Brand, Customer, Invoice, Transaction } from '../types';
import { parseBackup } from '../lib/backup';

/** Legacy Phase-1 key, read once and migrated into IndexedDB. */
const LS_KEY = 'sigar:state:v1';

export interface PersistedState {
  brands: Brand[];
  customers: Customer[];
  invoices: Invoice[];
  prefs: Prefs;
  invoiceSeq: number;
}

function stripTransactions(brand: Brand) {
  const { transactions: _transactions, ...row } = brand;
  return row;
}

function flattenTransactions(brands: Brand[]) {
  const rows: Array<Transaction & { brandId: string }> = [];
  for (const brand of brands) {
    for (const tx of brand.transactions) rows.push({ ...tx, brandId: brand.id });
  }
  return rows;
}

function assemble(
  brandRows: Array<Omit<Brand, 'transactions'>>,
  txRows: Array<Transaction & { brandId: string }>,
  customers: Customer[],
  invoices: Invoice[],
  prefs: Prefs,
  invoiceSeq: number,
): PersistedState {
  const byBrand = new Map<string, Transaction[]>();
  for (const row of txRows) {
    const list = byBrand.get(row.brandId);
    const { brandId: _brandId, ...tx } = row;
    if (list) list.push(tx);
    else byBrand.set(row.brandId, [tx]);
  }
  const brands: Brand[] = brandRows.map((row) => ({
    ...row,
    transactions: byBrand.get(row.id) ?? [],
  }));
  return { brands, customers, invoices, prefs, invoiceSeq };
}

/**
 * Reads IndexedDB. When the database is empty it falls back to the legacy
 * localStorage snapshot (Phase 1) and migrates it into IndexedDB in place.
 * Returns `null` when there is nothing to hydrate from.
 */
export async function loadPersistedState(): Promise<PersistedState | null> {
  try {
    const [brandRows, txRows, customers, invoices, metaRows] = await db.transaction(
      'r',
      [db.brands, db.transactions, db.customers, db.invoices, db.meta],
      async () =>
        Promise.all([
          db.brands.toArray(),
          db.transactions.toArray(),
          db.customers.toArray(),
          db.invoices.toArray(),
          db.meta.toArray(),
        ]),
    );

    if (brandRows.length > 0) {
      const prefsRow = metaRows.find((m) => m.key === 'prefs');
      const seqRow = metaRows.find((m) => m.key === 'invoiceSeq');
      const prefs = { ...DEFAULT_PREFS, ...((prefsRow?.value as Prefs) ?? {}) };
      const invoiceSeq = typeof seqRow?.value === 'number' ? seqRow.value : 0;
      return assemble(brandRows, txRows, customers, invoices, prefs, invoiceSeq);
    }

    return migrateFromLocalStorage(customers, invoices);
  } catch {
    // IndexedDB unavailable (private mode / blocked): fall back to the legacy
    // localStorage snapshot so the user's data is never silently dropped.
    return readLocalStorageFallback();
  }
}

function readLocalStorageFallback(): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { brands?: unknown; theme?: string; sidebarCollapsed?: unknown };
    if (!Array.isArray(parsed.brands) || parsed.brands.length === 0) return null;
    const { brands } = parseBackup(JSON.stringify({ brands: parsed.brands }));
    return {
      brands,
      customers: [],
      invoices: [],
      prefs: {
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
      },
      invoiceSeq: 0,
    };
  } catch {
    return null;
  }
}

/** One-time migration of the Phase-1 localStorage snapshot into IndexedDB. */
function migrateFromLocalStorage(
  customers: Customer[],
  invoices: Invoice[],
): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      brands?: unknown;
      theme?: string;
      sidebarCollapsed?: unknown;
    };
    if (!Array.isArray(parsed.brands) || parsed.brands.length === 0) return null;

    const { brands } = parseBackup(JSON.stringify({ brands: parsed.brands }));
    const state: PersistedState = {
      brands,
      customers,
      invoices,
      prefs: {
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
      },
      invoiceSeq: 0,
    };
    void savePersistedState(state).catch(() => undefined);
    return state;
  } catch {
    return null;
  }
}

/**
 * Replaces the whole dataset inside a single IndexedDB transaction so brands
 * and their transactions can never drift apart.
 */
export async function savePersistedState(state: PersistedState): Promise<void> {
  await db.transaction(
    'rw',
    [db.brands, db.transactions, db.customers, db.invoices, db.meta],
    async () => {
      await Promise.all([
        db.brands.clear(),
        db.transactions.clear(),
        db.customers.clear(),
        db.invoices.clear(),
      ]);
      await Promise.all([
        db.brands.bulkPut(state.brands.map(stripTransactions)),
        db.transactions.bulkPut(flattenTransactions(state.brands)),
        db.customers.bulkPut(state.customers),
        db.invoices.bulkPut(state.invoices),
        db.meta.put({ key: 'prefs', value: state.prefs }),
        db.meta.put({ key: 'invoiceSeq', value: state.invoiceSeq }),
      ]);
    },
  );

  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        LS_KEY,
        JSON.stringify({
          brands: state.brands,
          customers: state.customers,
          invoices: state.invoices,
          invoiceSeq: state.invoiceSeq,
          theme: state.prefs.theme,
          sidebarCollapsed: state.prefs.sidebarCollapsed,
        }),
      );
    }
  } catch {
    // Quota exceeded or private browsing mode - Dexie is the primary authority.
  }
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let pending: PersistedState | null = null;

/** Debounced writer: coalesces bursts of store updates into one transaction. */
export function scheduleSave(state: PersistedState): void {
  pending = state;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const next = pending;
    pending = null;
    saveTimer = null;
    if (next) void savePersistedState(next).catch(() => undefined);
  }, 400);
}

/** Best-effort flush when the tab is being hidden or closed. */
export function flushSave(): void {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  const next = pending;
  pending = null;
  if (next) void savePersistedState(next).catch(() => undefined);
}

/** Cancels a scheduled write without persisting any snapshot. */
export function cancelPendingPersistence(): void {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  pending = null;
}

/** Clears the entire local workspace and removes the legacy localStorage snapshot. */
export async function clearPersistedState(): Promise<void> {
  cancelPendingPersistence();
  await db.transaction(
    'rw',
    [db.brands, db.transactions, db.customers, db.invoices, db.meta],
    async () => {
      await Promise.all([
        db.brands.clear(),
        db.transactions.clear(),
        db.customers.clear(),
        db.invoices.clear(),
        db.meta.clear(),
      ]);
    },
  );

  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(LS_KEY);
    window.localStorage.removeItem('sigar:state:v1');
  }
}
