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
            resolve({ status: res.statusCode, data: data ? JSON.parse(data) : null });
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

async function run() {
  console.log('Testing /api/v1/brands/reset-sample endpoint...');
  const loginRes = await fetchJson('/auth/login', {
    method: 'POST',
    body: { username: 'admin', password: 'admin123' },
  });
  const token = loginRes.data.access_token;

  const resetRes = await fetchJson('/brands/reset-sample', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  console.log('Reset response status:', resetRes.status, resetRes.data);

  if (resetRes.status !== 200 && resetRes.status !== 201) {
    throw new Error(`Reset failed with status ${resetRes.status}`);
  }

  const brandsRes = await fetchJson('/brands', {
    headers: { Authorization: `Bearer ${token}` },
  });
  console.log(`Brands count after reset: ${brandsRes.data.length}`);
  if (brandsRes.data.length !== 4) {
    throw new Error(`Expected 4 brands, got ${brandsRes.data.length}`);
  }

  console.log('✓ Reset sample endpoint verified 100%!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
