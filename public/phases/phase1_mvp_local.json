{
  "phaseNumber": 1,
  "phaseCode": "PHASE_1_MVP_LOCAL",
  "targetAgent": "OpenCode",
  "phaseTitle": "نسخه پایه و عملیاتی تک‌فروشگاهی (MVP & Local-First)",
  "estimatedDuration": "2 تا 3 هفته",
  "executionPriority": "FIRST_PRIORITY (شروع فوری پروژه از این فاز)",
  "objective": "پیاده‌سازی کامل منطق محاسباتی خرید و فروش باکس و پاکت، سود و زیان لحظه‌ای هر باکس و پاکت، سایدبار صفحات، داشبورد اختصاصی هر سیگار با ثبت تاریخ فروش و داشبورد ادمین بدون نیاز به سرور.",
  "techStack": {
    "frontend": "React 18 + Vite + TypeScript",
    "styling": "Tailwind CSS (RTL Support + Vazirmatn Font) + Lucide Icons",
    "stateManagement": "React Hooks / Zustand",
    "localDatabase": "LocalStorage / IndexedDB",
    "backupFormat": "JSON Export / Import"
  },
  "openCodeImplementationSteps": [
    "Step 1: Initialize Vite + React + TypeScript + Tailwind CSS project with RTL direction and Vazirmatn font.",
    "Step 2: Create the calculation engine (calculateBrandMetrics) that converts total boxes bought and sold boxes/packets into remaining full boxes and loose packets.",
    "Step 3: Build the Right-Hand Collapsible Sidebar containing Main Pages, Admin Dashboard sub-pages, and the dynamic list of Cigarette Dashboards.",
    "Step 4: Build the Storefront View (4 global KPI summary cards + Cigarette Grid Cards + Inventory Table View).",
    "Step 5: Build the Dedicated Cigarette Dashboard View with Persian date transaction logging, transaction deletion (with automatic stock rollback), and daily sales aggregation.",
    "Step 6: Build the Admin Dashboard (Financial Analytics, Bulk Price Editor table, Global Ledger, and JSON Backup/Restore).",
    "Step 7: Build the Optimized Add/Edit Product Modal with one-click presets and live profit margin preview."
  ],
  "coreModules": [
    {
      "moduleId": "MOD_101",
      "name": "مدیریت کاتالوگ برندهای سیگار",
      "features": [
        "تعریف برند جدید با قالب‌های آماده (Presets) برای برندهای پرتکرار",
        "تنظیم تعداد پاکت در هر باکس (پیش‌فرض ۱۰ پاکت)",
        "ثبت قیمت خرید عمده باکس، فروش هر باکس، خرید پاکت و فروش تکی پاکت",
        "محاسبه خودکار قیمت خرید هر پاکت از روی قیمت خرید باکس"
      ]
    },
    {
      "moduleId": "MOD_102",
      "name": "موتور محاسبه هوشمند موجودی و تبدیل واحد (Box-to-Pack Engine)",
      "features": [
        "نگهداری موجودی پایه بر اساس کوچک‌ترین واحد (پاکت)",
        "محاسبه خودکار تعداد باکس کامل باقی‌مانده و پاکت‌های باز (Loose Packets)",
        "باز شدن خودکار یک باکس هنگام فروش تکی پاکت",
        "هشدار کسری موجودی برای سیگارهای زیر ۵ باکس"
      ]
    },
    {
      "moduleId": "MOD_103",
      "name": "داشبورد اختصاصی هر سیگار و تاریخچه تراکنش‌ها",
      "features": [
        "صفحه اختصاصی برای هر برند سیگار در سایدبار",
        "ثبت فروش باکس و پاکت به همراه تاریخ شمسی، ساعت و نام مشتری/توضیحات",
        "حذف تراکنش با بازگشت خودکار موجودی به انبار",
        "گزارش تجمیعی فروش روزانه به تفکیک تاریخ"
      ]
    },
    {
      "moduleId": "MOD_104",
      "name": "داشبورد ادمین و مدیریت کل",
      "features": [
        "رتبه‌بندی سودآورترین برندهای سیگار",
        "جدول ویرایش سریع و گروهی قیمت‌ها و موجودی (Bulk Editor)",
        "دفتر کل تراکنش‌های همه سیگارها با فیلتر تاریخ و نوع عملیات",
        "خروجی و ورودی فایل پشتیبان (JSON Backup)"
      ]
    }
  ],
  "dataModels": {
    "BrandEntity": {
      "id": "string",
      "name": "string",
      "color": "string",
      "packetsPerBox": "number (default: 10)",
      "boxBuyPrice": "number (Toman)",
      "boxSellPrice": "number (Toman)",
      "packetBuyPrice": "number (Toman)",
      "packetSellPrice": "number (Toman)",
      "totalBoxesBought": "number",
      "boxesSold": "number",
      "packetsSold": "number",
      "transactions": "Array<TransactionEntity>"
    },
    "TransactionEntity": {
      "id": "string",
      "type": "'box_sale' | 'pack_sale' | 'box_buy'",
      "qty": "number",
      "date": "string (Persian Date YYYY/MM/DD)",
      "time": "string (HH:mm)",
      "unitPrice": "number",
      "unitCost": "number",
      "note": "string"
    }
  },
  "sampleImportableDatabase": [
    {
      "id": "1",
      "name": "وینستون قرمز (Winston Red)",
      "color": "from-rose-500 to-red-600",
      "packetsPerBox": 10,
      "boxBuyPrice": 620000,
      "boxSellPrice": 680000,
      "packetBuyPrice": 62000,
      "packetSellPrice": 72000,
      "totalBoxesBought": 50,
      "boxesSold": 28,
      "packetsSold": 45,
      "transactions": [
        {
          "id": "t101",
          "type": "box_buy",
          "qty": 50,
          "date": "۱۴۰۵/۰۸/۱۰",
          "time": "۰۹:۱۵",
          "unitPrice": 620000,
          "unitCost": 620000,
          "note": "خرید عمده اولیه از پخش مرکزی"
        },
        {
          "id": "t102",
          "type": "box_sale",
          "qty": 28,
          "date": "۱۴۰۵/۰۸/۱۸",
          "time": "۱۱:۳۰",
          "unitPrice": 680000,
          "unitCost": 620000,
          "note": "فروش عمده باکس"
        }
      ]
    }
  ]
}