import type { Brand } from '../src/types';

export const TEST_BRANDS: Brand[] = [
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
        note: 'خرید عمده اولیه',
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
];
