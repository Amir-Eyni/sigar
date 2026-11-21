{
  "phaseNumber": 3,
  "phaseCode": "PHASE_3_BACKEND_CLOUD_FIFO",
  "targetAgent": "OpenCode",
  "phaseTitle": "بک‌اند ابری، دیتابیس PostgreSQL و حسابداری دقیق پارت‌های خرید (FIFO)",
  "estimatedDuration": "3 تا 4 هفته",
  "executionPriority": "THIRD_PRIORITY (برای چند کاربره شدن و مدیریت نوسان قیمت خرید)",
  "objective": "راه‌اندازی سرور مرکزی و دیتابیس رابطه‌ای ACID برای پشتیبانی از تغییر قیمت‌های مکرر خرید سیگار (مدیریت پارت‌های خرید با قیمت‌های متفاوت)، همگام‌سازی بین موبایل و کامپیوتر و مدیریت چند صندوقدار.",
  "techStack": {
    "backendFramework": "NestJS (Node.js + TypeScript) OR Supabase",
    "database": "PostgreSQL 16",
    "orm": "Prisma ORM / Drizzle ORM",
    "authentication": "JWT + OTP (ورود با شماره موبایل)",
    "syncEngine": "Offline-to-Cloud Sync Queue (Background Sync)",
    "caching": "Redis (برای سرعت گزارشات داشبورد)"
  },
  "openCodeImplementationSteps": [
    "Step 1: Initialize NestJS backend with Prisma ORM connected to PostgreSQL.",
    "Step 2: Create database migrations for cigarette_brands, inventory_batches (FIFO), and ledger_transactions.",
    "Step 3: Implement FIFO deduction service: when selling boxes or packs, deduct stock from the oldest inventory_batch with remaining_packets_in_batch > 0 and calculate exact profit based on that batch's unit cost.",
    "Step 4: Implement Role-Based Access Control (Admin vs Cashier vs Warehouse) so cashiers cannot view wholesale buy prices or net profits.",
    "Step 5: Connect React frontend to NestJS APIs using TanStack Query with offline mutation queue."
  ],
  "coreModules": [
    {
      "moduleId": "MOD_301",
      "name": "حسابداری پارت‌های خرید با قیمت متفاوت (FIFO Inventory Batching)",
      "features": [
        "ثبت هر بارِ خرید عمده به عنوان یک پارت مستقل (Batch) با قیمت خرید مخصوص همان روز",
        "کسر خودکار موجودی از قدیمی‌ترین پارت خرید (FIFO) هنگام فروش باکس یا پاکت",
        "محاسبه ۱۰۰٪ دقیق سود حتی زمانی که قیمت خرید سیگار در طول ماه چندین بار تغییر می‌کند"
      ]
    },
    {
      "moduleId": "MOD_302",
      "name": "مدیریت کاربران و سطح دسترسی (RBAC)",
      "features": [
        "نقش «مدیر اصلی (Admin)»: دسترسی کامل به سود خالص، قیمت خرید عمده و ویرایش گروهی",
        "نقش «فروشنده / صندوقدار (Cashier)»: فقط دسترسی به ثبت فروش باکس و پاکت بدون دیدن قیمت خرید عمده و سود کل مغازه",
        "نقش «انباردار (Warehouse)»: ثبت ورودی بار و شمارش موجودی"
      ]
    }
  ],
  "databaseSchemaSQL": {
    "tables": [
      {
        "tableName": "cigarette_brands",
        "columns": {
          "id": "UUID PRIMARY KEY DEFAULT gen_random_uuid()",
          "shop_id": "UUID NOT NULL",
          "name": "VARCHAR(150) NOT NULL",
          "barcode_box": "VARCHAR(50)",
          "barcode_pack": "VARCHAR(50)",
          "packets_per_box": "INT NOT NULL DEFAULT 10",
          "current_box_buy_price": "BIGINT NOT NULL",
          "current_box_sell_price": "BIGINT NOT NULL",
          "current_pack_buy_price": "BIGINT NOT NULL",
          "current_pack_sell_price": "BIGINT NOT NULL",
          "total_packets_in_stock": "INT NOT NULL DEFAULT 0",
          "created_at": "TIMESTAMPTZ DEFAULT NOW()"
        }
      },
      {
        "tableName": "inventory_batches",
        "description": "نگهداری پارت‌های خرید با قیمت‌های مختلف برای محاسبه دقیق سود (FIFO)",
        "columns": {
          "id": "UUID PRIMARY KEY DEFAULT gen_random_uuid()",
          "brand_id": "UUID REFERENCES cigarette_brands(id)",
          "boxes_purchased": "INT NOT NULL",
          "remaining_packets_in_batch": "INT NOT NULL",
          "box_buy_unit_cost": "BIGINT NOT NULL",
          "pack_buy_unit_cost": "BIGINT NOT NULL",
          "purchase_persian_date": "VARCHAR(10) NOT NULL",
          "supplier_name": "VARCHAR(120)",
          "created_at": "TIMESTAMPTZ DEFAULT NOW()"
        }
      },
      {
        "tableName": "ledger_transactions",
        "columns": {
          "id": "UUID PRIMARY KEY DEFAULT gen_random_uuid()",
          "brand_id": "UUID REFERENCES cigarette_brands(id)",
          "batch_id": "UUID REFERENCES inventory_batches(id) NULL",
          "tx_type": "VARCHAR(20) CHECK (tx_type IN ('BOX_BUY', 'BOX_SALE', 'PACK_SALE', 'WASTAGE'))",
          "qty": "INT NOT NULL",
          "packets_delta": "INT NOT NULL",
          "unit_price": "BIGINT NOT NULL",
          "unit_cost": "BIGINT NOT NULL",
          "total_amount": "BIGINT NOT NULL",
          "net_profit": "BIGINT NOT NULL",
          "persian_date": "VARCHAR(10) NOT NULL",
          "tx_time": "VARCHAR(8)",
          "note": "TEXT",
          "created_by_user_id": "UUID",
          "created_at": "TIMESTAMPTZ DEFAULT NOW()"
        }
      }
    ]
  },
  "restApiEndpoints": [
    { "method": "GET", "path": "/api/v1/brands", "description": "دریافت لیست تمام برندهای سیگار و موجودی" },
    { "method": "POST", "path": "/api/v1/brands", "description": "تعریف برند سیگار جدید" },
    { "method": "PATCH", "path": "/api/v1/brands/bulk-pricing", "description": "ویرایش گروهی قیمت‌ها در پنل ادمین" },
    { "method": "POST", "path": "/api/v1/transactions/sale", "description": "ثبت فروش باکس یا پاکت با الگوریتم FIFO" },
    { "method": "POST", "path": "/api/v1/transactions/purchase", "description": "شارژ انبار و ایجاد پارت خرید جدید" },
    { "method": "DELETE", "path": "/api/v1/transactions/:txId", "description": "حذف تراکنش و بازگرداندن خودکار موجودی" }
  ]
}