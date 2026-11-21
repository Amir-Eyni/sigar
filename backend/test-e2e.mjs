import { spawn } from 'child_process';

async function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  console.log('🚀 Starting Backend for Integration Verification...');
  const server = spawn('node', ['dist/main.js'], {
    cwd: process.cwd(),
    stdio: 'inherit',
    env: process.env,
  });

  try {
    // Wait for server to bind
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
        console.log('Wait error:', e.message, e.cause?.code || e.cause);
      }
    }

    if (!ready) {
      throw new Error('Backend failed to start within timeout');
    }
    console.log('✅ Backend started successfully!');

    // 1. Test Login
    console.log('--- 1. Testing Auth Login ---');
    const loginRes = await fetch('http://localhost:3000/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' }),
    });
    const loginData = await loginRes.json();
    console.log('Login status:', loginRes.status, 'User:', loginData.user?.username, 'Role:', loginData.user?.role);
    if (!loginData.access_token) throw new Error('No access token returned');
    const token = loginData.access_token;

    // 2. Test Brands
    console.log('--- 2. Testing Brands API & FIFO Stock ---');
    const brandsRes = await fetch('http://localhost:3000/api/v1/brands', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const brands = await brandsRes.json();
    console.log(`Fetched ${brands.length} brands:`);
    for (const b of brands) {
      console.log(` - ${b.name}: ${b.currentBoxes} boxes, ${b.currentPacks} packs (Total Packets: ${b.totalRemainingPackets})`);
    }

    // 3. Test Invoices Checkout (Real FIFO atomic depletion)
    console.log('--- 3. Testing Atomic POS Checkout Engine (FIFO) ---');
    const winstonRed = brands.find((b) => b.id === 'winston-red');
    const checkoutPayload = {
      customerName: 'تست خریدار سریع',
      paymentStatus: 'PAID_CASH',
      paidAmount: 680000 + 72000,
      jalaliDate: '1405/08/20',
      items: [
        {
          brandId: winstonRed.id,
          brandName: winstonRed.name,
          saleType: 'BOX',
          qty: 1,
          unitPrice: 680000,
        },
        {
          brandId: winstonRed.id,
          brandName: winstonRed.name,
          saleType: 'PACK',
          qty: 1,
          unitPrice: 72000,
        },
      ],
    };
    const checkoutRes = await fetch('http://localhost:3000/api/v1/invoices/checkout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(checkoutPayload),
    });
    const invoice = await checkoutRes.json();
    console.log('Checkout status:', checkoutRes.status, 'Invoice #:', invoice.invoiceNumber, 'Total:', invoice.totalAmount, 'Items:', invoice.items?.length);

    // 4. Verify Brand stock was depleted accurately (1 box + 1 pack = 11 packets)
    const brandAfterRes = await fetch(`http://localhost:3000/api/v1/brands/${winstonRed.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const brandAfter = await brandAfterRes.json();
    console.log(`Stock after checkout: ${brandAfter.currentBoxes} boxes, ${brandAfter.currentPacks} packs (Total: ${brandAfter.totalRemainingPackets})`);
    console.log(`Expected total remaining: ${winstonRed.totalRemainingPackets - 11}, Actual: ${brandAfter.totalRemainingPackets}`);
    if (brandAfter.totalRemainingPackets !== winstonRed.totalRemainingPackets - 11) {
      throw new Error('Stock depletion does not match FIFO consumption!');
    }
    console.log('✅ FIFO stock depletion verified!');

    // 5. Test Analytics Summary
    console.log('--- 4. Testing Analytics Summary ---');
    const summaryRes = await fetch('http://localhost:3000/api/v1/analytics/summary', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const summary = await summaryRes.json();
    console.log('Summary:', summary);

    console.log('🎉 ALL BACKEND E2E CHECKS PASSED PERFECTLY!');
  } finally {
    server.kill();
  }
}

run().catch((err) => {
  console.error('E2E Test Failed:', err);
  process.exit(1);
});
