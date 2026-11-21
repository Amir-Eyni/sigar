import { PrismaClient } from '../src/generated/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Starting Database Seeding ---');

  // 1. Create Default Tenant
  const tenant = await prisma.tenant.upsert({
    where: { id: 'tenant-main' },
    update: {},
    create: {
      id: 'tenant-main',
      name: 'فروشگاه سیگار و دخانیات مرکزی',
    },
  });
  console.log('Tenant:', tenant.id, tenant.name);

  // 1.1 Create Default Warehouses (Phase 4)
  const whMain = await prisma.warehouse.upsert({
    where: {
      tenantId_code: {
        tenantId: tenant.id,
        code: 'MAIN',
      },
    },
    update: {
      name: 'انبار مرکزی',
      location: 'مرکز پخش و دپوی اصلی',
      isDefault: true,
      isActive: true,
    },
    create: {
      id: 'wh-main',
      tenantId: tenant.id,
      name: 'انبار مرکزی',
      code: 'MAIN',
      location: 'مرکز پخش و دپوی اصلی',
      isDefault: true,
      isActive: true,
    },
  });
  console.log('Warehouse 1:', whMain.name, `[${whMain.code}]`);

  const whShop = await prisma.warehouse.upsert({
    where: {
      tenantId_code: {
        tenantId: tenant.id,
        code: 'SHOP',
      },
    },
    update: {
      name: 'فروشگاه / ویترین',
      location: 'فروشگاه اصلی و کانتر فروش',
      isDefault: false,
      isActive: true,
    },
    create: {
      id: 'wh-shop',
      tenantId: tenant.id,
      name: 'فروشگاه / ویترین',
      code: 'SHOP',
      location: 'فروشگاه اصلی و کانتر فروش',
      isDefault: false,
      isActive: true,
    },
  });
  console.log('Warehouse 2:', whShop.name, `[${whShop.code}]`);

  // 1.2 Default BotSetting (Phase 4)
  await prisma.botSetting.upsert({
    where: { tenantId: tenant.id },
    update: {},
    create: {
      tenantId: tenant.id,
      enableDailyReport: true,
      enableLowStockAlert: true,
      enableCreditAlert: true,
      dailyReportHour: 23,
    },
  });

  // 2. Create Users (ADMIN, CASHIER, WAREHOUSE)
  const passwordSalt = await bcrypt.genSalt(10);
  const users = [
    { username: 'admin', role: 'ADMIN', pass: 'admin123' },
    { username: 'cashier', role: 'CASHIER', pass: 'cashier123' },
    { username: 'warehouse', role: 'WAREHOUSE', pass: 'warehouse123' },
  ];

  for (const u of users) {
    const passwordHash = await bcrypt.hash(u.pass, passwordSalt);
    const user = await prisma.user.upsert({
      where: { username: u.username },
      update: { role: u.role, passwordHash },
      create: {
        username: u.username,
        passwordHash,
        role: u.role,
        tenantId: tenant.id,
      },
    });
    console.log(`User created/updated: ${user.username} [${user.role}]`);
  }

  // 3. Create Brands
  const brandsData = [
    {
      id: 'winston-red',
      name: 'وینستون قرمز (Winston Red)',
      color: 'rose',
      packetsPerBox: 10,
      boxBuyPrice: 620000,
      boxSellPrice: 680000,
      packBuyPrice: 62000,
      packSellPrice: 72000,
      barcodeBox: '6261234500011',
      barcodePack: '6261234500028',
      minBoxAlertThreshold: 5,
      buyQty: 50,
      boxSaleQty: 28,
      packSaleQty: 45,
    },
    {
      id: 'marlboro-gold',
      name: 'مارلبرو گلد (Marlboro Gold)',
      color: 'amber',
      packetsPerBox: 10,
      boxBuyPrice: 780000,
      boxSellPrice: 850000,
      packBuyPrice: 78000,
      packSellPrice: 90000,
      barcodeBox: '6261234500035',
      barcodePack: '6261234500042',
      minBoxAlertThreshold: 3,
      buyQty: 30,
      boxSaleQty: 12,
      packSaleQty: 60,
    },
    {
      id: 'winston-blue',
      name: 'وینستون آبی (Winston Blue)',
      color: 'blue',
      packetsPerBox: 10,
      boxBuyPrice: 610000,
      boxSellPrice: 660000,
      packBuyPrice: 61000,
      packSellPrice: 70000,
      barcodeBox: '6261234500059',
      barcodePack: '6261234500066',
      minBoxAlertThreshold: 4,
      buyQty: 40,
      boxSaleQty: 22,
      packSaleQty: 30,
    },
    {
      id: 'bahman-small',
      name: 'بهمن کوچک (Bahman)',
      color: 'emerald',
      packetsPerBox: 20,
      boxBuyPrice: 450000,
      boxSellPrice: 500000,
      packBuyPrice: 22500,
      packSellPrice: 27000,
      barcodeBox: '6261234500073',
      barcodePack: '6261234500080',
      minBoxAlertThreshold: 10,
      buyQty: 25,
      boxSaleQty: 18,
      packSaleQty: 120,
    },
  ];

  for (const b of brandsData) {
    const brand = await prisma.brand.upsert({
      where: { id: b.id },
      update: {
        name: b.name,
        color: b.color,
        packetsPerBox: b.packetsPerBox,
        boxBuyPrice: b.boxBuyPrice,
        boxSellPrice: b.boxSellPrice,
        packBuyPrice: b.packBuyPrice,
        packSellPrice: b.packSellPrice,
        barcodeBox: b.barcodeBox,
        barcodePack: b.barcodePack,
        minBoxAlertThreshold: b.minBoxAlertThreshold,
      },
      create: {
        id: b.id,
        tenantId: tenant.id,
        name: b.name,
        color: b.color,
        packetsPerBox: b.packetsPerBox,
        boxBuyPrice: b.boxBuyPrice,
        boxSellPrice: b.boxSellPrice,
        packBuyPrice: b.packBuyPrice,
        packSellPrice: b.packSellPrice,
        barcodeBox: b.barcodeBox,
        barcodePack: b.barcodePack,
        minBoxAlertThreshold: b.minBoxAlertThreshold,
      },
    });

    const initialPackets = b.buyQty * b.packetsPerBox;
    const soldPackets = b.boxSaleQty * b.packetsPerBox + b.packSaleQty;
    const remainingPackets = Math.max(0, initialPackets - soldPackets);
    const unitCostPerPacket = Math.round(b.boxBuyPrice / b.packetsPerBox);

    // PurchaseBatch linked to MAIN warehouse
    const batchId = `batch-${b.id}`;
    await prisma.purchaseBatch.upsert({
      where: { id: batchId },
      update: {
        initialPackets,
        remainingPackets,
        unitCostPerPacket,
        unitBoxBuyPrice: b.boxBuyPrice,
        warehouseId: whMain.id,
      },
      create: {
        id: batchId,
        tenantId: tenant.id,
        brandId: brand.id,
        warehouseId: whMain.id,
        initialPackets,
        remainingPackets,
        unitCostPerPacket,
        unitBoxBuyPrice: b.boxBuyPrice,
        jalaliDate: '1405/08/10',
        note: 'خرید عمده اولیه',
      },
    });

    // Transactions: buy, box_sale, pack_sale
    await prisma.transaction.upsert({
      where: { id: `tx-buy-${b.id}` },
      update: { warehouseId: whMain.id },
      create: {
        id: `tx-buy-${b.id}`,
        tenantId: tenant.id,
        brandId: brand.id,
        warehouseId: whMain.id,
        type: 'box_buy',
        qty: b.buyQty,
        unitPrice: b.boxBuyPrice,
        unitCost: b.boxBuyPrice,
        totalAmount: b.buyQty * b.boxBuyPrice,
        netProfit: 0,
        jalaliDate: '1405/08/10',
        time: '09:00',
        note: 'خرید اولیه',
      },
    });

    await prisma.transaction.upsert({
      where: { id: `tx-box-sale-${b.id}` },
      update: { warehouseId: whShop.id },
      create: {
        id: `tx-box-sale-${b.id}`,
        tenantId: tenant.id,
        brandId: brand.id,
        warehouseId: whShop.id,
        type: 'box_sale',
        qty: b.boxSaleQty,
        unitPrice: b.boxSellPrice,
        unitCost: b.boxBuyPrice,
        totalAmount: b.boxSaleQty * b.boxSellPrice,
        netProfit: b.boxSaleQty * (b.boxSellPrice - b.boxBuyPrice),
        jalaliDate: '1405/08/15',
        time: '11:00',
        note: 'فروش باکس عمده',
      },
    });

    await prisma.transaction.upsert({
      where: { id: `tx-pack-sale-${b.id}` },
      update: { warehouseId: whShop.id },
      create: {
        id: `tx-pack-sale-${b.id}`,
        tenantId: tenant.id,
        brandId: brand.id,
        warehouseId: whShop.id,
        type: 'pack_sale',
        qty: b.packSaleQty,
        unitPrice: b.packSellPrice,
        unitCost: unitCostPerPacket,
        totalAmount: b.packSaleQty * b.packSellPrice,
        netProfit: b.packSaleQty * (b.packSellPrice - unitCostPerPacket),
        jalaliDate: '1405/08/18',
        time: '18:00',
        note: 'فروش پاکت خرده',
      },
    });

    console.log(`Brand seeded: ${b.name} (remaining: ${remainingPackets} packets in ${whMain.name})`);
  }

  // 4. Sample Customer
  const customer = await prisma.customer.upsert({
    where: { id: 'cust-1' },
    update: {},
    create: {
      id: 'cust-1',
      tenantId: tenant.id,
      fullName: 'علی محمدی',
      shopName: 'سوپرمارکت بهار',
      phone: '09121112233',
      dueDate: '1405/09/01',
      note: 'مشتری معتبر خیابان بهار',
    },
  });
  console.log('Customer seeded:', customer.fullName);

  console.log('--- Database Seeding Complete ---');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
