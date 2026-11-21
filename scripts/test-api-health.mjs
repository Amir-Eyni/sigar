import http from 'node:http';

async function fetchJson(path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(`http://localhost:3000/api/v1${path}`);
    const req = http.request(
      url,
      {
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = data ? JSON.parse(data) : null;
            resolve({ status: res.statusCode, data: parsed });
          } catch (e) {
            resolve({ status: res.statusCode, raw: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (options.body) req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
    req.end();
  });
}

async function runAudit() {
  console.log('=== STARTING FULL BACKEND API & SECURITY AUDIT ===\n');

  // 1. Test Admin Login
  console.log('1. Testing Admin Authentication...');
  const adminLogin = await fetchJson('/auth/login', {
    method: 'POST',
    body: { username: 'admin', password: 'admin123' },
  });
  if (adminLogin.status !== 201 && adminLogin.status !== 200) {
    throw new Error(`Admin login failed: ${adminLogin.status}`);
  }
  const adminToken = adminLogin.data.access_token;
  console.log('   ✓ Admin login successful. Token acquired.');

  // 2. Test Cashier Login
  console.log('2. Testing Cashier Authentication...');
  const cashierLogin = await fetchJson('/auth/login', {
    method: 'POST',
    body: { username: 'cashier', password: 'cashier123' },
  });
  const cashierToken = cashierLogin.data.access_token;
  console.log('   ✓ Cashier login successful.');

  // 3. Test Warehouse Login
  console.log('3. Testing Warehouse Authentication...');
  const whLogin = await fetchJson('/auth/login', {
    method: 'POST',
    body: { username: 'warehouse', password: 'warehouse123' },
  });
  const whToken = whLogin.data.access_token;
  console.log('   ✓ Warehouse login successful.');

  // 4. Test RBAC security gating (Cashier accessing Admin BI overview)
  console.log('4. Testing RBAC Security Gating...');
  const forbiddenCheck = await fetchJson('/analytics/bi-overview', {
    headers: { Authorization: `Bearer ${cashierToken}` },
  });
  if (forbiddenCheck.status !== 403) {
    throw new Error(`RBAC failure: expected 403 Forbidden for Cashier on BI overview, got ${forbiddenCheck.status}`);
  }
  console.log('   ✓ Cashier blocked from Admin BI Analytics (403 Forbidden).');

  // 5. Test Brands Endpoint
  console.log('5. Testing Brands Retrieval...');
  const brandsRes = await fetchJson('/brands', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  if (brandsRes.status !== 200 || !Array.isArray(brandsRes.data)) {
    throw new Error(`Brands fetch failed: ${brandsRes.status}`);
  }
  console.log(`   ✓ Retrieved ${brandsRes.data.length} brands from database.`);

  // 6. Test Warehouses Endpoint
  console.log('6. Testing Warehouses Retrieval...');
  const whRes = await fetchJson('/warehouses', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  if (whRes.status !== 200 || !Array.isArray(whRes.data)) {
    throw new Error(`Warehouses fetch failed: ${whRes.status}`);
  }
  console.log(`   ✓ Retrieved ${whRes.data.length} warehouses (${whRes.data.map(w => w.name).join(', ')}).`);

  // 7. Test BI Analytics Overview
  console.log('7. Testing BI Analytics Overview & Summary...');
  const biRes = await fetchJson('/analytics/bi-overview', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  if (biRes.status !== 200 || !biRes.data.abcClassification) {
    throw new Error(`BI Analytics fetch failed: ${biRes.status}`);
  }
  const summaryRes = await fetchJson('/analytics/summary', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  if (summaryRes.status !== 200) {
    throw new Error(`Analytics Summary fetch failed: ${summaryRes.status}`);
  }
  console.log(`   ✓ BI Overview: Total Inventory Value = ${biRes.data.totalInventoryValue}, ABC Categories = ${biRes.data.abcClassification.length}`);
  console.log(`   ✓ Summary KPIs: Total Sales = ${summaryRes.data.totalSalesRevenue}, Net Profit = ${summaryRes.data.totalNetProfit}`);

  // 8. Test Customers Endpoint
  console.log('8. Testing Customers Retrieval...');
  const custRes = await fetchJson('/customers', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  if (custRes.status !== 200) {
    throw new Error(`Customers fetch failed: ${custRes.status}`);
  }
  console.log(`   ✓ Retrieved ${custRes.data.length} customers.`);

  // 9. Test Invoices Endpoint
  console.log('9. Testing Invoices Retrieval...');
  const invRes = await fetchJson('/invoices', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  if (invRes.status !== 200) {
    throw new Error(`Invoices fetch failed: ${invRes.status}`);
  }
  console.log(`   ✓ Retrieved ${invRes.data.length} invoices.`);

  // 10. Test Stock Transfers Endpoint
  console.log('10. Testing Stock Transfers Retrieval...');
  const stRes = await fetchJson('/stock-transfers', {
    headers: { Authorization: `Bearer ${whToken}` },
  });
  if (stRes.status !== 200) {
    throw new Error(`Stock transfers fetch failed: ${stRes.status}`);
  }
  console.log(`   ✓ Retrieved ${stRes.data.length} stock transfers.`);

  console.log('\n======================================================');
  console.log('ALL 10 API & DATABASE HEALTH CHECKS PASSED (100% HEALTHY)');
  console.log('======================================================\n');
}

runAudit().catch((err) => {
  console.error('Audit failed with error:', err);
  process.exit(1);
});
