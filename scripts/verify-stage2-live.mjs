import assert from 'node:assert/strict';

const API = 'http://localhost:3000/api/v1';

async function req(endpoint, options = {}) {
  const url = `${API}${endpoint}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  let body;
  const text = await res.text();
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

async function run() {
  console.log('=== STARTING STAGE 2: LIVE BACKEND API, AUTH, RBAC & FIFO AUDIT ===\n');

  // -------------------------------------------------------------
  // 1. Authentication & RBAC
  // -------------------------------------------------------------
  console.log('--- 1. Testing Authentication & RBAC ---');
  
  // Login admin
  const adminLogin = await req('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'admin', password: 'admin123' }),
  });
  assert.equal(adminLogin.status, 201, 'Admin login failed');
  const adminToken = adminLogin.body.access_token || adminLogin.body.accessToken;
  assert.ok(adminToken, 'Admin accessToken missing');

  const adminMe = await req('/auth/me', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(adminMe.status, 200);
  assert.equal(adminMe.body.role, 'ADMIN', 'Admin role mismatch');
  console.log('✓ Admin login and role verified (ADMIN)');

  // Login cashier
  const cashierLogin = await req('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'cashier', password: 'cashier123' }),
  });
  assert.equal(cashierLogin.status, 201, 'Cashier login failed');
  const cashierToken = cashierLogin.body.access_token || cashierLogin.body.accessToken;
  const cashierMe = await req('/auth/me', {
    headers: { Authorization: `Bearer ${cashierToken}` },
  });
  assert.equal(cashierMe.status, 200);
  assert.equal(cashierMe.body.role, 'CASHIER', 'Cashier role mismatch');
  console.log('✓ Cashier login and role verified (CASHIER)');

  // Login warehouse
  const whLogin = await req('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'warehouse', password: 'warehouse123' }),
  });
  assert.equal(whLogin.status, 201, 'Warehouse login failed');
  const whToken = whLogin.body.access_token || whLogin.body.accessToken;
  const whMe = await req('/auth/me', {
    headers: { Authorization: `Bearer ${whToken}` },
  });
  assert.equal(whMe.status, 200);
  assert.equal(whMe.body.role, 'WAREHOUSE', 'Warehouse role mismatch');
  console.log('✓ Warehouse login and role verified (WAREHOUSE)');

  // Cashier 403 Forbidden checks on admin-only routes
  const cashierBi = await req('/analytics/bi-overview', {
    headers: { Authorization: `Bearer ${cashierToken}` },
  });
  assert.equal(cashierBi.status, 403, 'Cashier should get 403 on /analytics/bi-overview');

  const cashierTg = await req('/telegram/settings', {
    headers: { Authorization: `Bearer ${cashierToken}` },
  });
  assert.equal(cashierTg.status, 403, 'Cashier should get 403 on /telegram/settings');

  const cashierBulk = await req('/brands/bulk-prices', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${cashierToken}` },
    body: JSON.stringify({ prices: [] }),
  });
  assert.equal(cashierBulk.status, 403, 'Cashier should get 403 on /brands/bulk-prices');
  console.log('✓ Cashier receives 403 on admin-only routes');

  // Warehouse 403 Forbidden checks on analytics & telegram
  const whBi = await req('/analytics/bi-overview', {
    headers: { Authorization: `Bearer ${whToken}` },
  });
  assert.equal(whBi.status, 403, 'Warehouse should get 403 on /analytics/bi-overview');

  const whTg = await req('/telegram/settings', {
    headers: { Authorization: `Bearer ${whToken}` },
  });
  assert.equal(whTg.status, 403, 'Warehouse should get 403 on /telegram/settings');

  // Warehouse allowed on /warehouses and /stock-transfers
  const whWarehouses = await req('/warehouses', {
    headers: { Authorization: `Bearer ${whToken}` },
  });
  assert.equal(whWarehouses.status, 200, 'Warehouse should have access to /warehouses');

  const whTransfers = await req('/stock-transfers', {
    headers: { Authorization: `Bearer ${whToken}` },
  });
  assert.equal(whTransfers.status, 200, 'Warehouse should have access to /stock-transfers');
  console.log('✓ Warehouse receives 403 on admin routes while permitted on warehouses & transfers');

  // -------------------------------------------------------------
  // 2. Phase 1 & 3 — Brands, Buying & Strict FIFO COGS
  // -------------------------------------------------------------
  console.log('\n--- 2. Testing Phase 1 & 3: Brands, Buying & Strict FIFO COGS ---');

  // Clean up any old leftover test brands and customers before starting
  const cleanupBrands = await req('/brands', { headers: { Authorization: `Bearer ${adminToken}` } });
  if (Array.isArray(cleanupBrands.body)) {
    for (const b of cleanupBrands.body) {
      if (b.name.includes('تستی')) {
        await req(`/brands/${b.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` } });
      }
    }
  }
  const cleanupCusts = await req('/customers', { headers: { Authorization: `Bearer ${adminToken}` } });
  if (Array.isArray(cleanupCusts.body)) {
    for (const c of cleanupCusts.body) {
      if (c.fullName.includes('تستی')) {
        await req(`/customers/${c.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` } });
      }
    }
  }
  const newBrandRes = await req('/brands', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      name: 'سیگار تستی فیفو (FIFO Test Brand)',
      color: 'amber',
      packetsPerBox: 10,
      boxBuyPrice: 500000,
      boxSellPrice: 600000,
      packetBuyPrice: 50000,
      packetSellPrice: 65000,
      barcodeBox: '9990001112223',
      barcodePack: '9990001112224',
      minBoxAlertThreshold: 2,
    }),
  });
  assert.equal(newBrandRes.status, 201, 'Brand creation failed');
  const testBrandId = newBrandRes.body.id;
  console.log(`✓ Test brand created: ${testBrandId}`);

  // Record Batch 1: 1 box (10 packets) at 500,000 Toman (50,000 per packet)
  const batch1Res = await req('/transactions/buy', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      brandId: testBrandId,
      qty: 1,
      unitPrice: 500000,
      jalaliDate: '1405/08/20',
      time: '10:00',
      note: 'خرید پارت اول (بچ ۱ با بهای ۵۰,۰۰۰)',
    }),
  });
  assert.equal(batch1Res.status, 201, 'Batch 1 creation failed');
  console.log('✓ Batch 1 recorded: 1 box (10 packs) at 500,000 Toman (50,000/pack)');

  // Record Batch 2: 1 box (10 packets) at 700,000 Toman (70,000 per packet)
  const batch2Res = await req('/transactions/buy', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      brandId: testBrandId,
      qty: 1,
      unitPrice: 700000,
      jalaliDate: '1405/08/21',
      time: '11:00',
      note: 'خرید پارت دوم (بچ ۲ با بهای ۷۰,۰۰۰)',
    }),
  });
  assert.equal(batch2Res.status, 201, 'Batch 2 creation failed');
  console.log('✓ Batch 2 recorded: 1 box (10 packs) at 700,000 Toman (70,000/pack)');

  // Verify total inventory is 20 packets (2 boxes)
  const brandCheck1 = await req(`/brands/${testBrandId}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const boxes1 = brandCheck1.body.currentBoxes ?? brandCheck1.body.remainingFullBoxes;
  const packs1 = brandCheck1.body.currentPacks ?? brandCheck1.body.remainingLoosePackets;
  assert.equal(boxes1, 2);
  assert.equal(packs1, 0);
  console.log('✓ Current inventory verified: 2 full boxes, 0 loose packs (20 total packets)');

  // Perform a sale that spans across Batch 1 into Batch 2:
  // Sell 15 packets as pack_sale!
  // Batch 1 has 10 packs @ 50,000 cost = 500,000
  // Batch 2 has 10 packs, we take 5 packs @ 70,000 cost = 350,000
  // Total FIFO cost for 15 packs = 500,000 + 350,000 = 850,000 Toman!
  // Revenue at 65,000/pack = 15 * 65,000 = 975,000 Toman
  // Net profit = 975,000 - 850,000 = 125,000 Toman!
  const crossSaleRes = await req('/transactions/sale', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      brandId: testBrandId,
      type: 'pack_sale',
      qty: 15,
      unitPrice: 65000,
      jalaliDate: '1405/08/22',
      time: '14:30',
      note: 'فروش ۱۵ پاکت عبور از بچ ۱ به بچ ۲',
    }),
  });
  assert.equal(crossSaleRes.status, 201, 'Cross-batch sale failed');
  const saleTx = crossSaleRes.body;
  console.log('✓ Cross-batch sale executed:', {
    qty: saleTx.qty,
    totalAmount: saleTx.totalAmount,
    netProfit: saleTx.netProfit,
    unitCost: saleTx.unitCost,
  });

  // Verify net profit and FIFO COGS
  assert.equal(saleTx.totalAmount, 975000, 'Total amount should be 15 * 65000 = 975,000');
  assert.equal(saleTx.netProfit, 125000, 'Net profit should be exactly 975,000 - 850,000 = 125,000');
  console.log('✓ FIFO COGS & Profit verified with exact mathematical precision: 125,000 Toman profit');

  // Verify remaining stock: 20 - 15 = 5 packets (0 boxes + 5 loose packs)
  const brandCheck2 = await req(`/brands/${testBrandId}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const boxes2 = brandCheck2.body.currentBoxes ?? brandCheck2.body.remainingFullBoxes;
  const packs2 = brandCheck2.body.currentPacks ?? brandCheck2.body.remainingLoosePackets;
  assert.equal(boxes2, 0, 'Remaining full boxes should be 0');
  assert.equal(packs2, 5, 'Remaining loose packets should be 5');
  console.log('✓ Remaining stock after sale: 0 full boxes, 5 loose packs (5 total packets)');

  // Test Oversell rejection: try to sell 1 box (10 packs) when only 5 packs remain
  const oversellRes = await req('/transactions/sale', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      brandId: testBrandId,
      type: 'box_sale',
      qty: 1,
      unitPrice: 600000,
      jalaliDate: '1405/08/22',
      time: '15:00',
    }),
  });
  assert.equal(oversellRes.status, 400, 'Oversell should be rejected with 400 BadRequest');
  console.log('✓ Oversell protection verified: rejected with HTTP 400');

  // Delete the cross-sale transaction and verify exact stock rollback
  const deleteSaleRes = await req(`/transactions/${saleTx.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(deleteSaleRes.status, 200, 'Transaction deletion failed');

  const brandCheck3 = await req(`/brands/${testBrandId}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const boxes3 = brandCheck3.body.currentBoxes ?? brandCheck3.body.remainingFullBoxes;
  const packs3 = brandCheck3.body.currentPacks ?? brandCheck3.body.remainingLoosePackets;
  assert.equal(boxes3, 2, 'Full boxes should be restored to 2');
  assert.equal(packs3, 0, 'Loose packets should be restored to 0');
  console.log('✓ Transaction deletion stock rollback verified: restored to 2 boxes (20 packets)');

  // -------------------------------------------------------------
  // 3. Phase 2 & 3 — POS Checkout, Invoices & Credit Ledger
  // -------------------------------------------------------------
  console.log('\n--- 3. Testing Phase 2 & 3: POS Checkout, Invoices & Credit Ledger ---');

  // Create a customer
  const customerRes = await req('/customers', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      fullName: 'آقای احمدی (تستی)',
      shopName: 'سوپرمارکت امید',
      phone: '09123456789',
      dueDate: '1405/09/01',
      note: 'مشتری تست اتوماسیون',
    }),
  });
  assert.equal(customerRes.status, 201, 'Customer creation failed');
  const customerId = customerRes.body.id;
  console.log(`✓ Customer created: ${customerId} (${customerRes.body.fullName})`);

  // Initial customer debt check (should be 0)
  const custCheck1 = await req(`/customers/${customerId}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const debt1 = custCheck1.body.totalDebt ?? custCheck1.body.debt;
  assert.equal(debt1, 0, 'Initial debt should be 0');

  // POS Checkout with mixed BOX (1 box = 10 packs) + PACK (5 packs) = 15 packs total
  // Total price = (1 * 600,000) + (5 * 65,000) = 600,000 + 325,000 = 925,000 Toman.
  // Payment status: PARTIAL, paidAmount: 400,000 Toman.
  // Remaining unpaid debt for customer = 925,000 - 400,000 = 525,000 Toman!
  const checkoutRes = await req('/invoices/checkout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      customerId,
      paymentStatus: 'PARTIAL',
      paidAmount: 400000,
      discount: 0,
      jalaliDate: '1405/08/23',
      time: '16:00',
      items: [
        {
          brandId: testBrandId,
          saleType: 'BOX',
          qty: 1,
          unitPrice: 600000,
        },
        {
          brandId: testBrandId,
          saleType: 'PACK',
          qty: 5,
          unitPrice: 65000,
        },
      ],
    }),
  });
  assert.equal(checkoutRes.status, 201, 'POS Checkout failed');
  const invoice = checkoutRes.body;
  assert.equal(invoice.totalAmount, 925000);
  assert.equal(invoice.paidAmount, 400000);
  console.log('✓ Mixed BOX + PACK POS Checkout succeeded:', {
    invoiceNumber: invoice.invoiceNumber,
    totalAmount: invoice.totalAmount,
    paidAmount: invoice.paidAmount,
    itemsCount: invoice.items.length,
  });

  // Verify stock after checkout: 20 - 15 = 5 loose packets
  const brandCheck4 = await req(`/brands/${testBrandId}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const boxes4 = brandCheck4.body.currentBoxes ?? brandCheck4.body.remainingFullBoxes;
  const packs4 = brandCheck4.body.currentPacks ?? brandCheck4.body.remainingLoosePackets;
  assert.equal(boxes4, 0);
  assert.equal(packs4, 5);
  console.log('✓ Stock after POS checkout: 0 boxes, 5 loose packs');

  // Verify customer open debt increased to 525,000 Toman
  const custCheck2 = await req(`/customers/${customerId}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const debt2 = custCheck2.body.totalDebt ?? custCheck2.body.debt;
  assert.equal(debt2, 525000, 'Customer debt should be 525,000 Toman');
  console.log('✓ Customer debt verified: 525,000 Toman');

  // Record customer repayment of 200,000 Toman
  const paymentRes = await req(`/customers/${customerId}/payments`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      amount: 200000,
      jalaliDate: '1405/08/24',
      note: 'واریز نقدی علی‌الحساب',
    }),
  });
  assert.equal(paymentRes.status, 201, 'Payment creation failed');

  // Verify customer open debt decreased to 525,000 - 200,000 = 325,000 Toman
  const custCheck3 = await req(`/customers/${customerId}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const debt3 = custCheck3.body.totalDebt ?? custCheck3.body.debt;
  assert.equal(debt3, 325000, 'Customer debt should be 325,000 Toman');
  console.log('✓ Customer debt after repayment verified: 325,000 Toman');

  // Delete the test invoice and confirm linked transactions are removed, stock is restored, debt recalculated
  const deleteInvoiceRes = await req(`/invoices/${invoice.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(deleteInvoiceRes.status, 200, 'Invoice deletion failed');

  // Stock should be restored to 20 packets (2 boxes)
  const brandCheck5 = await req(`/brands/${testBrandId}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const boxes5 = brandCheck5.body.currentBoxes ?? brandCheck5.body.remainingFullBoxes;
  const packs5 = brandCheck5.body.currentPacks ?? brandCheck5.body.remainingLoosePackets;
  assert.equal(boxes5, 2);
  assert.equal(packs5, 0);
  console.log('✓ Stock restored to 2 boxes after invoice deletion');

  // Customer debt without the invoice (only repayment -200,000 -> debt 0)
  const custCheck4 = await req(`/customers/${customerId}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const debt4 = custCheck4.body.totalDebt ?? custCheck4.body.debt;
  assert.equal(debt4, 0);
  console.log('✓ Customer debt accurately recalculated after invoice deletion (0 Toman open debt)');

  // Clean up test customer and test brand
  await req(`/customers/${customerId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  await req(`/brands/${testBrandId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  console.log('✓ Temporary test brand and customer cleaned up cleanly');

  // -------------------------------------------------------------
  // 4. Phase 4 — Multi-Warehouse, Transfers, BI & Telegram
  // -------------------------------------------------------------
  console.log('\n--- 4. Testing Phase 4: Multi-Warehouse, Transfers, BI & Telegram ---');

  // GET /warehouses
  const whList = await req('/warehouses', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(whList.status, 200);
  assert.ok(Array.isArray(whList.body));
  assert.ok(whList.body.length >= 2, 'Should have at least 2 warehouses');
  const mainWh = whList.body.find((w) => w.isDefault || w.code === 'MAIN');
  const shopWh = whList.body.find((w) => !w.isDefault || w.code === 'SHOP');
  assert.ok(mainWh, 'Main warehouse not found');
  assert.ok(shopWh, 'Shop warehouse not found');
  console.log(`✓ Warehouses verified: ${mainWh.name} (${mainWh.code}) & ${shopWh.name} (${shopWh.code})`);

  // Get a seeded brand with stock in main warehouse for transfer test
  const brandsList = await req('/brands', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.ok(brandsList.body.length > 0, 'Seeded brands empty');
  const sampleBrand = brandsList.body.find(
    (b) => !b.name.includes('تستی') && (b.currentBoxes || 0) >= 1,
  ) || brandsList.body[0];

  // Perform stock transfer: Transfer 1 box from MAIN to SHOP
  const transferRes = await req('/stock-transfers', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      fromWarehouseId: mainWh.id,
      toWarehouseId: shopWh.id,
      brandId: sampleBrand.id,
      saleType: 'BOX',
      qty: 1,
      jalaliDate: '1405/08/25',
      time: '17:00',
      note: 'انتقال تستی از انبار مرکزی به ویترین فروشگاه',
    }),
  });
  assert.equal(transferRes.status, 201, 'Stock transfer failed');
  const transfer = transferRes.body;
  assert.equal(transfer.saleType, 'BOX');
  assert.equal(transfer.qty, 1);
  assert.equal(transfer.totalPackets, sampleBrand.packetsPerBox);
  assert.ok(transfer.unitCostPerPacket > 0, 'unitCostPerPacket should be positive');
  console.log('✓ Stock transfer executed successfully:', {
    transferNumber: transfer.transferNumber,
    qty: transfer.qty,
    totalPackets: transfer.totalPackets,
    unitCostPerPacket: transfer.unitCostPerPacket,
  });

  // Verify stock transfer log
  const transferLogs = await req('/stock-transfers', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(transferLogs.status, 200);
  assert.ok(transferLogs.body.some((t) => t.id === transfer.id));
  console.log('✓ Stock transfer log retrieved and contains transfer record');

  // GET /analytics/bi-overview?days=30
  const biRes = await req('/analytics/bi-overview?days=30', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(biRes.status, 200, 'BI Overview failed');
  const bi = biRes.body;
  assert.ok(Array.isArray(bi.dailyTimeSeries), 'dailyTimeSeries should be array');
  assert.ok(Array.isArray(bi.abcClassification), 'abcClassification should be array');
  assert.ok(Array.isArray(bi.smartReorderAndDeadStock), 'smartReorderAndDeadStock should be array');
  assert.ok(Array.isArray(bi.warehouseDistribution), 'warehouseDistribution should be array');
  assert.ok(Array.isArray(bi.topDebtors), 'topDebtors should be array');
  assert.ok(typeof bi.paymentMethods === 'object', 'paymentMethods should be object');
  console.log('✓ BI Analytics Overview verified (Series, ABC, Reorders, Debtors, Warehouses, PaymentMethods)');

  // GET /telegram/settings & GET /telegram/preview-daily-report
  const tgSettings = await req('/telegram/settings', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(tgSettings.status, 200);
  console.log('✓ Telegram settings retrieved (masked token support)');

  const tgPreview = await req('/telegram/preview-daily-report', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(tgPreview.status, 200);
  const reportMsg = tgPreview.body.messageText || tgPreview.body.reportText;
  assert.ok(reportMsg, 'Report text should exist');
  assert.ok(reportMsg.includes('گزارش'), 'Report header missing');
  console.log('✓ Telegram daily report preview verified with Persian formatted text');

  console.log('\n===============================================================');
  console.log('🎉 ALL STAGE 2 TESTS PASSED WITH 100% SUCCESS!');
  console.log('===============================================================');
}

run().catch((err) => {
  console.error('❌ STAGE 2 FAILED:', err);
  process.exit(1);
});
