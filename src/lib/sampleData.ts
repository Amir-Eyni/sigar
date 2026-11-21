import type { Brand, Transaction } from '../types';

/**
 * Demo data. Derived counters match the sample database of `mvp.md`
 * (Winston Red: 50 boxes bought, 28 boxes sold, 45 packs sold) plus three
 * extra brands so the storefront, ranking and low-stock views are meaningful.
 */
export const SAMPLE_BRANDS: Brand[] = [
  {
    id: 'winston-red',
    barcodeBox: '6261234500011',
    barcodePack: '6261234500028',
    name: 'وینستون قرمز (Winston Red)',
    color: 'rose',
    packetsPerBox: 10,
    boxBuyPrice: 620000,
    boxSellPrice: 680000,
    packetBuyPrice: 62000,
    packetSellPrice: 72000,
    transactions: [
      {
        id: 't101',
        type: 'box_buy',
        qty: 50,
        date: '1405/08/10',
        time: '09:15',
        unitPrice: 620000,
        unitCost: 620000,
        note: 'خرید عمده اولیه از پخش مرکزی',
      },
      {
        id: 't102',
        type: 'box_sale',
        qty: 28,
        date: '1405/08/18',
        time: '11:30',
        unitPrice: 680000,
        unitCost: 620000,
        note: 'فروش عمده باکس',
      },
      {
        id: 't103',
        type: 'pack_sale',
        qty: 45,
        date: '1405/08/19',
        time: '18:20',
        unitPrice: 72000,
        unitCost: 62000,
        note: 'فروش پاکتی خرده',
      },
    ],
  },
  {
    id: 'marlboro-gold',
    barcodeBox: '6261234500035',
    barcodePack: '6261234500042',
    name: 'مارلبرو گلد (Marlboro Gold)',
    color: 'amber',
    packetsPerBox: 10,
    boxBuyPrice: 780000,
    boxSellPrice: 850000,
    packetBuyPrice: 78000,
    packetSellPrice: 90000,
    transactions: [
      {
        id: 'm101',
        type: 'box_buy',
        qty: 30,
        date: '1405/08/12',
        time: '10:05',
        unitPrice: 780000,
        unitCost: 780000,
        note: 'خرید از پخش شمال',
      },
      {
        id: 'm102',
        type: 'box_sale',
        qty: 12,
        date: '1405/08/16',
        time: '12:40',
        unitPrice: 850000,
        unitCost: 780000,
        note: 'فروش به سوپرمارکت ولیعصر',
      },
      {
        id: 'm103',
        type: 'pack_sale',
        qty: 60,
        date: '1405/08/19',
        time: '19:10',
        unitPrice: 90000,
        unitCost: 78000,
        note: 'فروش خرده',
      },
    ],
  },
  {
    id: 'winston-blue',
    barcodeBox: '6261234500059',
    barcodePack: '6261234500066',
    name: 'وینستون آبی (Winston Blue)',
    color: 'blue',
    packetsPerBox: 10,
    boxBuyPrice: 610000,
    boxSellPrice: 660000,
    packetBuyPrice: 61000,
    packetSellPrice: 70000,
    transactions: [
      {
        id: 'b101',
        type: 'box_buy',
        qty: 40,
        date: '1405/08/11',
        time: '08:50',
        unitPrice: 610000,
        unitCost: 610000,
        note: 'خرید عمده',
      },
      {
        id: 'b102',
        type: 'box_sale',
        qty: 22,
        date: '1405/08/17',
        time: '16:25',
        unitPrice: 660000,
        unitCost: 610000,
        note: 'فروش عمده',
      },
      {
        id: 'b103',
        type: 'pack_sale',
        qty: 30,
        date: '1405/08/19',
        time: '20:05',
        unitPrice: 70000,
        unitCost: 61000,
        note: 'فروش خرده',
      },
    ],
  },
  {
    id: 'bahman-small',
    barcodeBox: '6261234500073',
    barcodePack: '6261234500080',
    name: 'بهمن کوچک (Bahman)',
    color: 'emerald',
    packetsPerBox: 20,
    boxBuyPrice: 450000,
    boxSellPrice: 500000,
    packetBuyPrice: 22500,
    packetSellPrice: 27000,
    transactions: [
      {
        id: 'h101',
        type: 'box_buy',
        qty: 25,
        date: '1405/08/09',
        time: '09:40',
        unitPrice: 450000,
        unitCost: 450000,
        note: 'خرید عمده (۲۰ پاکت در باکس)',
      },
      {
        id: 'h102',
        type: 'box_sale',
        qty: 18,
        date: '1405/08/15',
        time: '13:15',
        unitPrice: 500000,
        unitCost: 450000,
        note: 'فروش عمده',
      },
      {
        id: 'h103',
        type: 'pack_sale',
        qty: 120,
        date: '1405/08/18',
        time: '17:45',
        unitPrice: 27000,
        unitCost: 22500,
        note: 'فروش پاکتی',
      },
    ],
  },
];

export function cloneSampleBrands(): Brand[] {
  return JSON.parse(JSON.stringify(SAMPLE_BRANDS)) as Brand[];
}

/** Small helper so ids are always unique even on older browsers. */
export function newId(prefix = 'id'): string {
  const cryptoObj = globalThis.crypto as Crypto | undefined;
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return `${prefix}_${cryptoObj.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function newTransaction(input: Omit<Transaction, 'id'>): Transaction {
  return { ...input, id: newId('tx') };
}
