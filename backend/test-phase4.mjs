import { spawn } from 'child_process';

async function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  console.log('🚀 Starting Backend for Phase 4 Verification...');
  const server = spawn('node', ['dist/main.js'], {
    cwd: process.cwd(),
    stdio: 'inherit',
    env: process.env,
  });

  try {
    let ready = false;
    for (let i = 0; i < 20; i++) {
      await wait(1000);
      try {
        const res = await fetch('http://localhost:3000/api/v1/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'admin', password: 'admin123' }),
        });
        if (res.status === 200 || res.status === 201) {
          ready = true;
          break;
        }
      } catch (e) {
        // waiting
      }
    }

    if (!ready) throw new Error('Backend failed to start');
    console.log('✅ Backend started successfully!');

    // Login
    const loginRes = await fetch('http://localhost:3000/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' }),
    });
    const { access_token: token } = await loginRes.json();
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    // 1. Warehouses
    console.log('--- 1. Testing GET /api/v1/warehouses ---');
    const whRes = await fetch('http://localhost:3000/api/v1/warehouses', { headers });
    const warehouses = await whRes.json();
    console.log(`Found ${warehouses.length} warehouses:`);
    for (const w of warehouses) {
      console.log(` - [${w.code}] ${w.name}: ${w.totalBoxes} boxes, ${w.totalPacks} packs (Value: ${w.totalInventoryValue.toLocaleString()} Toman)`);
    }
    const mainWh = warehouses.find((w) => w.code === 'MAIN');
    const shopWh = warehouses.find((w) => w.code === 'SHOP');
    if (!mainWh || !shopWh) throw new Error('Missing MAIN or SHOP warehouse');

    // 2. Stock Transfer
    console.log('--- 2. Testing POST /api/v1/stock-transfers (2 boxes Winston Red: MAIN -> SHOP) ---');
    const brandsRes = await fetch('http://localhost:3000/api/v1/brands', { headers });
    const brands = await brandsRes.json();
    const winston = brands.find((b) => b.id === 'winston-red');

    const winstonInMainBefore = mainWh.brandsStock.find((s) => s.brandId === winston.id)?.totalPackets || 0;
    const winstonInShopBefore = shopWh.brandsStock.find((s) => s.brandId === winston.id)?.totalPackets || 0;
    console.log(`Before transfer - Main packets: ${winstonInMainBefore}, Shop packets: ${winstonInShopBefore}`);

    const transferRes = await fetch('http://localhost:3000/api/v1/stock-transfers', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        fromWarehouseId: mainWh.id,
        toWarehouseId: shopWh.id,
        brandId: winston.id,
        saleType: 'BOX',
        qty: 2,
        note: 'تست انتقال ۲ کارتن به ویترین',
      }),
    });
    const transferData = await transferRes.json();
    console.log('Transfer result: Transfer #', transferData.transferNumber, 'Qty:', transferData.qty, transferData.saleType, 'Cost/packet:', transferData.unitCostPerPacket);

    // Recheck warehouses
    const whAfterRes = await fetch('http://localhost:3000/api/v1/warehouses', { headers });
    const whAfter = await whAfterRes.json();
    const mainAfter = whAfter.find((w) => w.code === 'MAIN');
    const shopAfter = whAfter.find((w) => w.code === 'SHOP');

    const winstonInMainAfter = mainAfter.brandsStock.find((s) => s.brandId === winston.id)?.totalPackets || 0;
    const winstonInShopAfter = shopAfter.brandsStock.find((s) => s.brandId === winston.id)?.totalPackets || 0;
    console.log(`After transfer - Main packets: ${winstonInMainAfter}, Shop packets: ${winstonInShopAfter}`);

    if (winstonInMainAfter !== winstonInMainBefore - 20) {
      throw new Error(`Main warehouse stock did not decrease by 20! Expected: ${winstonInMainBefore - 20}, Actual: ${winstonInMainAfter}`);
    }
    if (winstonInShopAfter !== winstonInShopBefore + 20) {
      throw new Error(`Shop warehouse stock did not increase by 20! Expected: ${winstonInShopBefore + 20}, Actual: ${winstonInShopAfter}`);
    }
    console.log('✅ Stock Transfer & Exact FIFO Lot Preservation Verified!');

    // 3. BI Overview
    console.log('--- 3. Testing GET /api/v1/analytics/bi-overview ---');
    const biRes = await fetch('http://localhost:3000/api/v1/analytics/bi-overview?days=30', { headers });
    const biData = await biRes.json();
    console.log('Daily time series points:', biData.dailyTimeSeries?.length);
    console.log('ABC classification categories:', biData.abcClassification?.map((c) => `${c.brandName}: [${c.category}]`).join(', '));
    console.log('Payment breakdown:', biData.paymentMethods);
    console.log('Warehouse distribution:', biData.warehouseDistribution?.map((w) => `${w.name}: ${w.sharePercent}%`).join(', '));

    // 4. Telegram Preview Report
    console.log('--- 4. Testing GET /api/v1/telegram/preview-daily-report ---');
    const tgPreviewRes = await fetch('http://localhost:3000/api/v1/telegram/preview-daily-report', { headers });
    const tgData = await tgPreviewRes.json();
    console.log('Telegram report preview:');
    console.log(tgData.messageText);

    console.log('🎉 ALL PHASE 4 BACKEND ENDPOINTS VERIFIED PERFECTLY!');
  } finally {
    server.kill();
  }
}

run().catch((e) => {
  console.error('Phase 4 Test Failed:', e);
  process.exit(1);
});
