import assert from 'node:assert/strict';

async function testFrontend() {
  console.log('--- Checking Frontend HTML and Assets on http://localhost:5173 ---');
  const res = await fetch('http://localhost:5173/');
  assert.equal(res.status, 200, 'Frontend root should return 200');
  const html = await res.text();

  assert.ok(html.includes('dir="rtl"'), 'HTML must have dir="rtl"');
  assert.ok(html.includes('lang="fa-IR"'), 'HTML must have lang="fa-IR"');
  assert.ok(html.includes('سامانه هوشمند حسابداری و انبارداری سیگار'), 'HTML title missing');
  assert.ok(html.includes('/src/main.tsx'), 'main.tsx module script missing');
  console.log('✓ Frontend index.html served with RTL, fa-IR, and correct Persian title');

  // Verify main.tsx is accessible and compiles
  const mainRes = await fetch('http://localhost:5173/src/main.tsx');
  assert.equal(mainRes.status, 200, 'src/main.tsx should return 200');
  console.log('✓ Vite dev server actively transpiles and serves src/main.tsx');

  // Verify App.tsx
  const appRes = await fetch('http://localhost:5173/src/App.tsx');
  assert.equal(appRes.status, 200, 'src/App.tsx should return 200');
  console.log('✓ Vite dev server actively transpiles and serves src/App.tsx');
}

testFrontend().then(() => {
  console.log('✓ Frontend static & dev server checks passed!');
}).catch((err) => {
  console.error('❌ Frontend check failed:', err);
  process.exit(1);
});
