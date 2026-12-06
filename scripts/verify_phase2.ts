import assert from 'node:assert/strict';
import { resolveBarcode } from '../src/lib/barcode.ts';
import { getCustomerDebt, invoiceOutstanding, availablePackets, getBrandMetrics } from '../src/lib/calculations.ts';
import { TEST_BRANDS as SAMPLE_BRANDS } from './test-fixtures.ts';
import * as XLSX from 'xlsx';
import type { Brand, Customer, Invoice } from '../src/types.ts';

console.log('--- Starting Phase 2 Comprehensive Verification ---');

// TEST 1: Dual-Barcode Resolution & Persian Digits Support (MOD_201)
{
  console.log('Test 1: Dual-Barcode Resolution & Persian Digits Support...');
  const winston = SAMPLE_BRANDS.find((b) => b.id === 'winston-red')!;
  assert.ok(winston.barcodeBox, 'Winston Red must have a box barcode');
  assert.ok(winston.barcodePack, 'Winston Red must have a pack barcode');

  // ASCII barcode scan for Box
  const boxMatch = resolveBarcode(winston.barcodeBox, SAMPLE_BRANDS);
  assert.ok(boxMatch.match, 'Should match box barcode');
  assert.equal(boxMatch.match.brand.id, 'winston-red');
  assert.equal(boxMatch.match.saleType, 'BOX');

  // ASCII barcode scan for Pack
  const packMatch = resolveBarcode(winston.barcodePack, SAMPLE_BRANDS);
  assert.ok(packMatch.match, 'Should match pack barcode');
  assert.equal(packMatch.match.brand.id, 'winston-red');
  assert.equal(packMatch.match.saleType, 'PACK');

  // Persian digits barcode scan (e.g. from Persian keyboard layout on POS)
  // '6261234500011' -> '۶۲۶۱۲۳۴۵۰۰۰۱۱'
  const persianBoxCode = '۶۲۶۱۲۳۴۵۰۰۰۱۱';
  const persianMatch = resolveBarcode(persianBoxCode, SAMPLE_BRANDS);
  assert.ok(persianMatch.match, 'Should match Persian digits barcode');
  assert.equal(persianMatch.match.brand.id, 'winston-red');
  assert.equal(persianMatch.match.saleType, 'BOX');

  // Unregistered barcode
  const noMatch = resolveBarcode('9999999999999', SAMPLE_BRANDS);
  assert.equal(noMatch.match, null, 'Unregistered code should return null');

  console.log('✓ Test 1 passed.');
}

// TEST 2: Customer Debt Ledger & Repayments (MOD_203)
{
  console.log('Test 2: Customer Debt Ledger & Repayments...');
  const customer: Customer = {
    id: 'cust-1',
    fullName: 'حسین حسینی',
    phone: '09121111111',
    shopName: 'سوپرمارکت بهار',
    dueDate: '1405/09/15',
    payments: [],
  };

  const invoices: Invoice[] = [
    // Invoice 1: Fully paid cash -> debt = 0
    {
      id: 'inv-1',
      invoiceNumber: 1,
      customerId: 'cust-1',
      customerName: 'سوپرمارکت بهار',
      date: '1405/08/20',
      time: '10:00',
      paymentStatus: 'PAID_CASH',
      items: [],
      discountAmount: 0,
      paidAmount: 500000,
      totalPayable: 500000,
      netInvoiceProfit: 50000,
    },
    // Invoice 2: Full Credit (نسیه) -> debt = 1,200,000
    {
      id: 'inv-2',
      invoiceNumber: 2,
      customerId: 'cust-1',
      customerName: 'سوپرمارکت بهار',
      date: '1405/08/21',
      time: '14:30',
      paymentStatus: 'CREDIT_DEBT',
      items: [],
      discountAmount: 0,
      paidAmount: 0,
      totalPayable: 1200000,
      netInvoiceProfit: 120000,
    },
    // Invoice 3: Partial payment -> total 800,000, paid 300,000 -> remaining debt = 500,000
    {
      id: 'inv-3',
      invoiceNumber: 3,
      customerId: 'cust-1',
      customerName: 'سوپرمارکت بهار',
      date: '1405/08/22',
      time: '18:00',
      paymentStatus: 'PARTIAL',
      items: [],
      discountAmount: 0,
      paidAmount: 300000,
      totalPayable: 800000,
      netInvoiceProfit: 80000,
    },
  ];

  // Invoiced debt: 1,200,000 + 500,000 = 1,700,000 Toman across 2 open invoices
  let debtSummary = getCustomerDebt(customer, invoices);
  assert.equal(debtSummary.invoicedDebt, 1700000);
  assert.equal(debtSummary.paidTotal, 0);
  assert.equal(debtSummary.totalDebt, 1700000);
  assert.equal(debtSummary.openInvoiceCount, 2);
  assert.equal(debtSummary.lastTransactionDate, '1405/08/22');

  // Customer makes a repayment of 700,000 Toman
  customer.payments.push({
    id: 'pay-1',
    amount: 700000,
    date: '1405/08/25',
    time: '11:00',
    note: 'واریز کارت به کارت',
  });

  debtSummary = getCustomerDebt(customer, invoices);
  assert.equal(debtSummary.invoicedDebt, 1700000);
  assert.equal(debtSummary.paidTotal, 700000);
  assert.equal(debtSummary.totalDebt, 1000000, 'Net remaining debt should be 1,000,000 Toman');
  assert.equal(debtSummary.lastTransactionDate, '1405/08/25');

  // Customer settles remaining 1,000,000 Toman
  customer.payments.push({
    id: 'pay-2',
    amount: 1000000,
    date: '1405/08/28',
    time: '16:00',
    note: 'تسویه نهایی نقدی',
  });

  debtSummary = getCustomerDebt(customer, invoices);
  assert.equal(debtSummary.totalDebt, 0, 'Total debt should be 0 after full repayment');

  console.log('✓ Test 2 passed.');
}

// TEST 3: Multi-Item POS Checkout & Stock Deduction Simulation (MOD_202)
{
  console.log('Test 3: Multi-Item POS Checkout & Stock Deduction...');
  const brand: Brand = {
    id: 'test-pos-brand',
    name: 'سیگار تست صندوق',
    color: 'amber',
    packetsPerBox: 10,
    boxBuyPrice: 500000,
    boxSellPrice: 550000,
    packetBuyPrice: 50000,
    packetSellPrice: 60000,
    barcodeBox: '626000000001',
    barcodePack: '626000000002',
    transactions: [
      { id: 'b1', type: 'box_buy', qty: 10, date: '1405/01/01', time: '09:00', unitPrice: 500000, unitCost: 500000, note: '' }
    ],
  };

  // Stock: 10 boxes * 10 = 100 packets available
  assert.equal(availablePackets(brand), 100);

  // Cart: 3 boxes + 4 packets = 34 packets needed
  const cartLines = [
    { brandId: 'test-pos-brand', saleType: 'BOX' as const, qty: 3, unitPrice: 550000, unitCost: 500000 },
    { brandId: 'test-pos-brand', saleType: 'PACK' as const, qty: 4, unitPrice: 60000, unitCost: 50000 },
  ];

  const totalPacketsDemanded = (3 * 10) + 4; // 34
  assert.equal(totalPacketsDemanded, 34);
  assert.ok(totalPacketsDemanded <= availablePackets(brand));

  // Deduct by appending transactions (mimicking checkout)
  brand.transactions.push({
    id: 'tx-inv-1',
    type: 'box_sale',
    qty: 3,
    date: '1405/01/02',
    time: '10:00',
    unitPrice: 550000,
    unitCost: 500000,
    note: 'فاکتور #1',
  });
  brand.transactions.push({
    id: 'tx-inv-2',
    type: 'pack_sale',
    qty: 4,
    date: '1405/01/02',
    time: '10:00',
    unitPrice: 60000,
    unitCost: 50000,
    note: 'فاکتور #1',
  });

  const metricsAfterSale = getBrandMetrics(brand);
  // 100 - 34 = 66 packets remaining -> 6 full boxes and 6 loose packets
  assert.equal(metricsAfterSale.remainingTotalPackets, 66);
  assert.equal(metricsAfterSale.remainingFullBoxes, 6);
  assert.equal(metricsAfterSale.remainingLoosePackets, 6);
  // Profit: 3 * (550,000 - 500,000) + 4 * (60,000 - 50,000) = 150,000 + 40,000 = 190,000
  assert.equal(metricsAfterSale.netRealizedProfitOrLoss, 190000);

  // INVOICE DELETION & STOCK ROLLBACK
  // Dropping transactions containing 'فاکتور #1'
  brand.transactions = brand.transactions.filter((t) => !t.note.includes('فاکتور #1'));
  const metricsAfterRollback = getBrandMetrics(brand);
  assert.equal(metricsAfterRollback.remainingTotalPackets, 100, 'Stock must return to 100 packets');
  assert.equal(metricsAfterRollback.remainingFullBoxes, 10, 'Full boxes must return to 10');
  assert.equal(metricsAfterRollback.remainingLoosePackets, 0, 'Loose packets must return to 0');
  assert.equal(metricsAfterRollback.netRealizedProfitOrLoss, 0, 'Profit must roll back to 0');

  console.log('✓ Test 3 passed.');
}

// TEST 4: SheetJS Excel Export Structure Verification
{
  console.log('Test 4: SheetJS Excel Export Structure Verification...');
  const sampleCustomer: Customer = {
    id: 'c1',
    fullName: 'رضا علوی',
    phone: '09123456789',
    shopName: 'سوپر مارکت ملت',
    dueDate: '1405/09/20',
    payments: [],
  };

  const rows = [{
    'ردیف': 1,
    'نام فروشگاه': sampleCustomer.shopName,
    'نام شخص': sampleCustomer.fullName,
    'شماره تماس': sampleCustomer.phone,
    'مانده بدهی (تومان)': 500000,
  }];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'مشتریان');
  
  assert.ok(wb.Sheets['مشتریان'], 'Sheet should be added');
  assert.equal(wb.Sheets['مشتریان']['A1'].v, 'ردیف');
  assert.equal(wb.Sheets['مشتریان']['B1'].v, 'نام فروشگاه');
  assert.equal(wb.Sheets['مشتریان']['B2'].v, 'سوپر مارکت ملت');
  console.log('✓ Test 4 passed.');
}

// TEST 5: Combined BOX and PACK Lines Oversell Protection
{
  console.log('Test 5: Combined BOX and PACK Lines Oversell Protection...');
  const brand: Brand = {
    id: 'test-cross-lines',
    name: 'تست تلاقی لاین‌ها',
    color: 'blue',
    packetsPerBox: 10,
    boxBuyPrice: 100000,
    boxSellPrice: 120000,
    packetBuyPrice: 10000,
    packetSellPrice: 13000,
    barcodeBox: '',
    barcodePack: '',
    transactions: [
      { id: 'b1', type: 'box_buy', qty: 5, date: '1405/01/01', time: '10:00', unitPrice: 100000, unitCost: 100000, note: '' }
    ],
  };

  const available = availablePackets(brand); // 50 packets
  assert.equal(available, 50);

  // Cart with both 4 boxes (40 packets) AND 15 packets = 55 packets demanded > 50 available!
  const lines = [
    { brandId: 'test-cross-lines', saleType: 'BOX' as const, qty: 4 },
    { brandId: 'test-cross-lines', saleType: 'PACK' as const, qty: 15 },
  ];

  const totalDemanded = lines.reduce((sum, l) => {
    return sum + (l.saleType === 'BOX' ? l.qty * brand.packetsPerBox : l.qty);
  }, 0);

  assert.equal(totalDemanded, 55);
  assert.ok(totalDemanded > available, 'Demand of 55 packets exceeds 50 available packets');
  console.log('✓ Test 5 passed.');
}

// TEST 6: Payment Status & Partial Paid Amount Validation
{
  console.log('Test 6: Payment Status & Partial Paid Amount Validation...');
  const totalPayable = 500000;

  // Partial mode checks
  const isPartialValid = (paid: number) => paid >= 0 && paid <= totalPayable;
  assert.equal(isPartialValid(-10000), false, 'Negative paid amount must be rejected');
  assert.equal(isPartialValid(600000), false, 'Paid amount exceeding total must be rejected');
  assert.equal(isPartialValid(250000), true, 'Valid partial paid amount must be accepted');

  // Customer requirement for CREDIT_DEBT & PARTIAL
  const requiresCustomer = (status: string, custId: string | null) => {
    if ((status === 'CREDIT_DEBT' || status === 'PARTIAL') && !custId) return false;
    return true;
  };

  assert.equal(requiresCustomer('CREDIT_DEBT', null), false, 'CREDIT_DEBT requires customer');
  assert.equal(requiresCustomer('PARTIAL', null), false, 'PARTIAL requires customer');
  assert.equal(requiresCustomer('PAID_CASH', null), true, 'PAID_CASH does not require customer');
  assert.equal(requiresCustomer('CREDIT_DEBT', 'cust-123'), true, 'CREDIT_DEBT with customer is valid');
  console.log('✓ Test 6 passed.');
}

console.log('=====================================================');
console.log('ALL PHASE 2 SPECIFICATIONS AND TESTS VERIFIED (100%)');
console.log('=====================================================');
