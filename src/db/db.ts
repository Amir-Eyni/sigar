import Dexie, { type Table } from 'dexie';
import type { AppTheme, Brand, Customer, Invoice, Transaction, UserRole } from '../types';

/** Brand row as stored in IndexedDB — transactions live in their own table. */
export type BrandRow = Omit<Brand, 'transactions'>;

/** Transaction row as stored in IndexedDB, back-referenced to its brand. */
export type TxRow = Transaction & { brandId: string };

export interface MetaRow {
  key: 'prefs' | 'invoiceSeq' | 'migrated';
  value: unknown;
}

export interface Prefs {
  theme: AppTheme;
  sidebarCollapsed: boolean;
  role?: UserRole;
}

/**
 * Phase 2 storage layer: Dexie (IndexedDB).
 *
 * Transactions are normalized into their own indexed table so the history can
 * grow far beyond the ~5 MB localStorage limit while keeping brand rows small.
 */
export class SigarDB extends Dexie {
  brands!: Table<BrandRow, string>;
  transactions!: Table<TxRow, string>;
  customers!: Table<Customer, string>;
  invoices!: Table<Invoice, string>;
  meta!: Table<MetaRow, string>;

  constructor() {
    super('sigar-pos');
    this.version(1).stores({
      brands: 'id, name',
      transactions: 'id, brandId, date, type',
      customers: 'id, fullName, phone',
      invoices: 'id, invoiceNumber, customerId, date',
      meta: 'key',
    });
  }
}

export const db = new SigarDB();

export const DB_NAME = 'sigar-pos';
export const DB_VERSION = 1;

export const DEFAULT_PREFS: Prefs = { theme: 'dark', sidebarCollapsed: false, role: 'ADMIN' };
