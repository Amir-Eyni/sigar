/**
 * Runs during the Vercel build (where DATABASE_URL is available) to make sure
 * the production Postgres database matches the Prisma schema.
 *
 * - `prisma db push` is additive and safe to run on every deploy.
 * - The demo seed only runs when the database has no users yet, so redeploys
 *   never duplicate data.
 */
const path = require('path');
const { execSync } = require('child_process');

const backendRoot = path.join(__dirname, '..');

async function main() {
  if (!process.env.DATABASE_URL) {
    console.log('[deploy-setup] DATABASE_URL is not set - skipping database setup.');
    return;
  }

  const { PrismaClient } = require('../src/generated/client');
  const prisma = new PrismaClient();

  try {
    console.log('[deploy-setup] Applying Prisma schema to the database...');
    execSync('npx prisma db push --schema=prisma/schema.postgresql.prisma --skip-generate', {
      cwd: backendRoot,
      stdio: 'inherit',
      env: process.env,
    });

    let userCount = 0;
    try {
      const rows = await prisma.$queryRawUnsafe('SELECT COUNT(*)::int AS count FROM "User"');
      userCount = Number(rows?.[0]?.count ?? 0);
    } catch (error) {
      console.warn('[deploy-setup] Could not count users, assuming empty:', error.message);
    }

    if (userCount === 0) {
      console.log('[deploy-setup] Empty database detected - seeding demo data...');
      execSync('npx tsx prisma/seed.ts', {
        cwd: backendRoot,
        stdio: 'inherit',
        env: process.env,
      });
    } else {
      console.log(`[deploy-setup] Database already seeded (${userCount} users) - skipping seed.`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('[deploy-setup] Database setup failed:', error);
  process.exit(1);
});
