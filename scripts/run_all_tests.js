import { buildSync } from 'esbuild';
import { spawnSync } from 'node:child_process';

console.log('Bundling test suites...');
buildSync({
  entryPoints: [
    'scripts/verify_phase1.ts',
    'scripts/verify_phase2.ts',
    'scripts/verify_phase3_phase4_e2e.ts',
  ],
  outdir: 'scripts/dist',
  outExtension: { '.js': '.cjs' },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  packages: 'external',
});

console.log('\n========================================');
console.log('RUNNING PHASE 1 TEST SUITE');
console.log('========================================');
const r1 = spawnSync('node', ['scripts/dist/verify_phase1.cjs'], { stdio: 'inherit' });
if (r1.status !== 0) process.exit(r1.status ?? 1);

console.log('\n========================================');
console.log('RUNNING PHASE 2 TEST SUITE');
console.log('========================================');
const r2 = spawnSync('node', ['scripts/dist/verify_phase2.cjs'], { stdio: 'inherit' });
if (r2.status !== 0) process.exit(r2.status ?? 1);

console.log('\n========================================');
console.log('RUNNING PHASES 3 & 4 E2E TEST SUITE');
console.log('========================================');
const r3 = spawnSync('node', ['scripts/dist/verify_phase3_phase4_e2e.cjs'], { stdio: 'inherit' });
if (r3.status !== 0) process.exit(r3.status ?? 1);

console.log('\n========================================');
console.log('ALL PHASES 1, 2, 3 & 4 VERIFIED (100% PASS)');
console.log('========================================\n');
