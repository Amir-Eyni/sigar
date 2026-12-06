import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../src/db/db';
import {
  clearPersistedState,
  scheduleSave,
  type PersistedState,
} from '../../src/db/persistence';
import { useStore } from '../../src/store/useStore';
import { shouldResetForTenantChange } from '../../src/lib/auth';

function emptyPersistedState(): PersistedState {
  return {
    brands: [],
    customers: [],
    invoices: [],
    prefs: { theme: 'dark', sidebarCollapsed: false, role: 'ADMIN' },
    invoiceSeq: 0,
  };
}

describe('workspace isolation', () => {
  beforeEach(async () => {
    localStorage.clear();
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
    useStore.setState({
      brands: [],
      customers: [],
      invoices: [],
      invoiceSeq: 0,
      hydrated: true,
      view: { name: 'overview_grid' },
    });
  });

  it('resetWorkspace empties Zustand state and persisted browser storage', async () => {
    useStore.setState({
      brands: [
        {
          id: 'brand-a',
          name: 'Account A brand',
          color: 'rose',
          packetsPerBox: 10,
          boxBuyPrice: 100,
          boxSellPrice: 120,
          packetBuyPrice: 10,
          packetSellPrice: 12,
          transactions: [],
        },
      ],
      customers: [],
      invoices: [],
      invoiceSeq: 0,
    });
    localStorage.setItem(
      'sigar:state:v1',
      JSON.stringify({ brands: useStore.getState().brands }),
    );

    await useStore.getState().resetWorkspace();

    expect(useStore.getState().brands).toEqual([]);
    expect(useStore.getState().customers).toEqual([]);
    expect(useStore.getState().invoices).toEqual([]);
    expect(useStore.getState().invoiceSeq).toBe(0);
    expect(localStorage.getItem('sigar:state:v1')).toBeNull();
    expect(await db.brands.count()).toBe(0);
  });

  it('cancelled logout write cannot recreate a stale snapshot after the delay', async () => {
    await db.brands.put({
      id: 'brand-a',
      name: 'Stale brand',
      color: 'rose',
      packetsPerBox: 10,
      boxBuyPrice: 100,
      boxSellPrice: 120,
      packetBuyPrice: 10,
      packetSellPrice: 12,
    });
    scheduleSave(emptyPersistedState());
    await clearPersistedState();

    await new Promise((resolve) => setTimeout(resolve, 500));

    expect(await db.brands.count()).toBe(0);
    expect(await db.transactions.count()).toBe(0);
    expect(await db.customers.count()).toBe(0);
    expect(await db.invoices.count()).toBe(0);
  });

  it('switching tenant always requires a reset', () => {
    expect(shouldResetForTenantChange('tenant-a', 'tenant-b')).toBe(true);
    expect(shouldResetForTenantChange(null, 'tenant-b')).toBe(true);
  });

  it('same tenant login does not require a workspace reset', () => {
    expect(shouldResetForTenantChange('tenant-a', 'tenant-a')).toBe(false);
  });
});
