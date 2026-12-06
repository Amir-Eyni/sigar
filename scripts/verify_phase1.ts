import assert from 'node:assert/strict';
import { getBrandMetrics, getPortfolioMetrics, availablePackets, salePacketsNeeded, marginPercent } from '../src/lib/calculations.ts';
import { TEST_BRANDS as SAMPLE_BRANDS } from './test-fixtures.ts';
import { buildBackup, parseBackup } from '../src/lib/backup.ts';
import { formatJalali, dateTimeKey, normalizeDate, normalizeTime } from '../src/lib/persianDate.ts';
import { enDigits } from '../src/lib/format.ts';
import type { Brand, Transaction } from '../src/types.ts';

console.log('--- Starting Phase 1 Comprehensive Verification ---');

// TEST 1: Box-to-Pack Conversion & Golden Formulas (Winston Red from phase_1.json)
{
  console.log('Test 1: Box-to-Pack Conversion & Winston Red Golden Formulas...');
  const winston = SAMPLE_BRANDS.find((b) => b.id === 'winston-red');
  assert.ok(winston, 'Winston Red must exist in SAMPLE_BRANDS');

  const metrics = getBrandMetrics(winston);

  // Specifications:
  // 50 boxes bought * 10 packets = 500 packets total bought
  assert.equal(metrics.totalBoxesBought, 50, 'Total boxes bought should be 50');
  assert.equal(metrics.totalPacketsBought, 500, 'Total packets bought should be 500');

  // 28 boxes sold + 45 packets sold = 325 total packets sold
  assert.equal(metrics.boxesSold, 28, 'Boxes sold should be 28');
  assert.equal(metrics.packetsSold, 45, 'Packets sold should be 45');
  assert.equal(metrics.totalPacketsSoldAll, 325, 'Total packets sold should be 325');

  // Remaining: 500 - 325 = 175 packets -> 17 full boxes, 5 loose packets
  assert.equal(metrics.remainingTotalPackets, 175, 'Remaining packets should be 175');
  assert.equal(metrics.remainingFullBoxes, 17, 'Remaining full boxes should be 17');
  assert.equal(metrics.remainingLoosePackets, 5, 'Remaining loose packets should be 5');

  // Financials:
  // Profit per box: 680,000 - 620,000 = 60,000
  assert.equal(metrics.profitPerBox, 60000, 'Profit per box should be 60,000 Toman');
  assert.equal(metrics.lossPerBox, 0, 'Loss per box should be 0');

  // Profit per pack: 72,000 - 62,000 = 10,000
  assert.equal(metrics.profitPerPack, 10000, 'Profit per pack should be 10,000 Toman');
  assert.equal(metrics.lossPerPack, 0, 'Loss per pack should be 0');

  // Total purchase cost: 50 * 620,000 = 31,000,000
  assert.equal(metrics.totalPurchaseCost, 31000000, 'Total purchase cost should be 31,000,000 Toman');

  // Sales revenue: 28 * 680,000 + 45 * 72,000 = 19,040,000 + 3,240,000 = 22,280,000
  assert.equal(metrics.totalSalesRevenue, 22280000, 'Total sales revenue should be 22,280,000 Toman');

  // COGS: 28 * 620,000 + 45 * 62,000 = 17,360,000 + 2,790,000 = 20,150,000
  assert.equal(metrics.costOfGoodsSold, 20150000, 'COGS should be 20,150,000 Toman');

  // Net realized profit: 22,280,000 - 20,150,000 = 2,130,000
  assert.equal(metrics.netRealizedProfitOrLoss, 2130000, 'Net realized profit should be 2,130,000 Toman');

  // Inventory valuation: 175 * 62,000 = 10,850,000
  assert.equal(metrics.inventoryValue, 10850000, 'Inventory valuation should be 10,850,000 Toman');

  // Low stock: 17 boxes >= 5 threshold -> isLowStock: false
  assert.equal(metrics.isLowStock, false, '17 boxes is above threshold (5)');
  console.log('✓ Test 1 passed.');
}

// TEST 2: Transaction Deletion and Automatic Stock Rollback (MOD_103 Single Source of Truth)
{
  console.log('Test 2: Automatic Stock Rollback upon Transaction Deletion...');
  const baseWinston = SAMPLE_BRANDS.find((b) => b.id === 'winston-red')!;
  
  // Clone brand
  const winstonClone: Brand = JSON.parse(JSON.stringify(baseWinston));
  
  // Delete t103 (pack_sale: 45)
  winstonClone.transactions = winstonClone.transactions.filter((t) => t.id !== 't103');
  let metrics = getBrandMetrics(winstonClone);
  
  assert.equal(metrics.packetsSold, 0, 'Packets sold should be 0 after deleting pack_sale');
  assert.equal(metrics.remainingTotalPackets, 220, 'Remaining packets should be 220');
  assert.equal(metrics.remainingFullBoxes, 22, 'Remaining full boxes should be 22');
  assert.equal(metrics.remainingLoosePackets, 0, 'Remaining loose packets should be 0');
  assert.equal(metrics.netRealizedProfitOrLoss, 28 * 60000, 'Net profit should roll back to box sales only');

  // Delete t102 (box_sale: 28)
  winstonClone.transactions = winstonClone.transactions.filter((t) => t.id !== 't102');
  metrics = getBrandMetrics(winstonClone);
  assert.equal(metrics.boxesSold, 0, 'Boxes sold should be 0 after deleting box_sale');
  assert.equal(metrics.remainingTotalPackets, 500, 'Remaining packets should roll back to 500');
  assert.equal(metrics.remainingFullBoxes, 50, 'Remaining full boxes should roll back to 50');
  assert.equal(metrics.remainingLoosePackets, 0, 'Remaining loose packets should be 0');
  assert.equal(metrics.netRealizedProfitOrLoss, 0, 'Net profit should be 0');
  console.log('✓ Test 2 passed.');
}

// TEST 3: Low Stock Warning Threshold (< 5 boxes default & custom threshold)
{
  console.log('Test 3: Low Stock Warning Threshold...');
  const brand: Brand = {
    id: 'test-low-stock',
    name: 'تست کمبود موجودی',
    color: 'rose',
    packetsPerBox: 10,
    boxBuyPrice: 100000,
    boxSellPrice: 120000,
    packetBuyPrice: 10000,
    packetSellPrice: 13000,
    transactions: [
      { id: 'b1', type: 'box_buy', qty: 10, date: '1405/01/01', time: '10:00', unitPrice: 100000, unitCost: 100000, note: '' },
      // Sold 6 boxes -> 4 boxes remain (40 packets)
      { id: 's1', type: 'box_sale', qty: 6, date: '1405/01/02', time: '11:00', unitPrice: 120000, unitCost: 100000, note: '' },
    ],
  };

  const metrics = getBrandMetrics(brand);
  assert.equal(metrics.remainingFullBoxes, 4);
  assert.equal(metrics.isLowStock, true, '4 boxes should trigger low stock alert (< 5)');

  // With custom threshold of 3 boxes:
  brand.minBoxAlertThreshold = 3;
  const metricsCustom = getBrandMetrics(brand);
  assert.equal(metricsCustom.isLowStock, false, '4 boxes should not trigger alert when threshold is 3');
  console.log('✓ Test 3 passed.');
}

// TEST 4: Portfolio Metrics Aggregation
{
  console.log('Test 4: Portfolio Metrics Aggregation...');
  const portfolio = getPortfolioMetrics(SAMPLE_BRANDS);
  assert.equal(portfolio.brandCount, SAMPLE_BRANDS.length);
  assert.ok(portfolio.totalPurchaseCost > 0);
  assert.ok(portfolio.totalSalesRevenue > 0);
  assert.ok(portfolio.inventoryValue > 0);
  console.log('✓ Test 4 passed.');
}

// TEST 5: Backup & Restore Integrity (MOD_104 & Phase 2 backward compatibility)
{
  console.log('Test 5: Backup & Restore Engine...');
  const backupJson = buildBackup(SAMPLE_BRANDS, [], [], 0);
  const restored = parseBackup(backupJson);

  assert.equal(restored.brands.length, SAMPLE_BRANDS.length);
  assert.equal(restored.brands[0].name, SAMPLE_BRANDS[0].name);
  assert.equal(restored.brands[0].transactions.length, SAMPLE_BRANDS[0].transactions.length);

  // Test legacy format backward compatibility (only { brands: [...] })
  const legacyBackupJson = JSON.stringify({ brands: SAMPLE_BRANDS });
  const restoredLegacy = parseBackup(legacyBackupJson);
  assert.equal(restoredLegacy.brands.length, SAMPLE_BRANDS.length);
  assert.deepEqual(restoredLegacy.customers, []);
  assert.deepEqual(restoredLegacy.invoices, []);
  assert.equal(restoredLegacy.invoiceSeq, 0);
  console.log('✓ Test 5 passed.');
}

// TEST 6: Persian Date Normalization, Formatting & Canonical Chronological Sorting
{
  console.log('Test 6: Persian Date Utilities & Canonical Sorting...');
  assert.equal(enDigits('۱۴۰۵/۰۸/۱۰'), '1405/08/10');
  assert.equal(formatJalali('1405/08/10'), '۱۴۰۵/۰۸/۱۰');
  assert.equal(normalizeDate('1405-8-5'), '1405/08/05');
  assert.equal(normalizeTime('9:5'), '09:05');

  // Chronological sort with dateTimeKey
  const d1 = dateTimeKey('1405/08/10', '09:15');
  const d2 = dateTimeKey('1405/08/18', '11:30');
  const d3 = dateTimeKey('1405/08/18', '18:00');
  assert.ok(d1 < d2);
  assert.ok(d2 < d3);
  console.log('✓ Test 6 passed.');
}

// TEST 7: Overselling Prevention
{
  console.log('Test 7: Overselling Prevention...');
  const winston = SAMPLE_BRANDS.find((b) => b.id === 'winston-red')!;
  const available = availablePackets(winston); // 175 packets
  assert.equal(available, 175);

  // Attempting to sell 18 boxes = 180 packets > 175 -> should be blocked
  const needed18Boxes = salePacketsNeeded('box_sale', 18, winston.packetsPerBox);
  assert.equal(needed18Boxes, 180);
  assert.ok(needed18Boxes > available, '18 boxes requires 180 packets which exceeds 175 available');

  // Selling 17 boxes = 170 packets <= 175 -> allowed
  const needed17Boxes = salePacketsNeeded('box_sale', 17, winston.packetsPerBox);
  assert.equal(needed17Boxes, 170);
  assert.ok(needed17Boxes <= available, '17 boxes requires 170 packets which is within 175 available');
  console.log('✓ Test 7 passed.');
}

console.log('=====================================================');
console.log('ALL PHASE 1 SPECIFICATIONS AND TESTS VERIFIED (100%)');
console.log('=====================================================');
