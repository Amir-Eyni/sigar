# 🚬 سامانه هوشمند حسابداری، انبارداری و فروش سیگار (Cigarette Accounting & Inventory System)

این مخزن شامل مشخصات مهندسی، معماری نرم‌افزار، سیستم طراحی رابط کاربری (UI Schema) و فایل‌های فازبندی JSON برای ساخت یک **اپلیکیشن جامع حسابداری و انبارداری سیگار (عمده‌فروشی و خرده‌فروشی)** است.

این مستند به گونه‌ای طراحی و ساختاردهی شده است که بتوانید آن را مستقیماً به ایجنت کدنویسی **OpenCode** (یا هر دستیار هوش مصنوعی دیگری) بدهید تا پروژه را فاز به فاز و بدون خطا پیاده‌سازی کند.

---

## 🤖 دستورالعمل ویژه برای ایجنت OpenCode (Agent Instructions)

اگر شما ایجنت **OpenCode** هستید و کاربر از شما خواسته این پروژه را بسازید یا توسعه دهید، لطفاً قوانین زیر را به صورت دقیق رعایت کنید:

1. **فایل‌های مرجع پروژه:**
   - `ui_design_system_schema.json`: مشخصات کامل رابط کاربری، سایدبار، رنگ‌ها، مودال‌ها و فرمول‌های نمایش داده شده در فرانت‌اند.
   - `phase1_mvp_local.json`: مشخصات کامل فاز ۱ (نسخه عملیاتی تک‌فروشگاهی آفلاین - **اولویت اول اجرا**).
   - `phase2_pwa_pos_barcode.json`: مشخصات فاز ۲ (نسخه نصبی PWA/Tauri، سیستم دو بارکده باکس/پاکت، چاپ فاکتور و حساب نسیه).
   - `phase3_backend_cloud_fifo.json`: مشخصات فاز ۳ (بک‌اند NestJS/Supabase، دیتابیس PostgreSQL و حسابداری FIFO پارت‌های خرید).
   - `phase4_bi_multibranch_bot.json`: مشخصات فاز ۴ (هوش تجاری، چند انباره/ویزیتور و ربات گزارش شبانه تلگرام).

2. **قوانین طلایی منطق تجاری (Core Business Logic Rules):**
   - **جهت صفحه و زبان:** کل رابط کاربری باید کاملاً راست‌چین (`dir="rtl"`)، به زبان فارسی و با فونت `Vazirmatn` باشد.
   - **کوچک‌ترین واحد انبار (Base Inventory Unit):** هر باکس سیگار شامل تعدادی پاکت است (پیش‌فرض `packetsPerBox = 10`). موجودی کل باید بر اساس **پاکت** محاسبه شود تا وقتی فروشنده ۱ پاکت تکی می‌فروشد، به طور خودکار ۱ باکس باز شده و موجودی به صورت `X باکس کامل + Y پاکت باز` نمایش داده شود.
   - **فرمول‌های الزامی هر برند سیگار:**
     - `profitPerBox = Math.max(0, boxSellPrice - boxBuyPrice)` (میزان سود هر باکس)
     - `lossPerBox = Math.max(0, boxBuyPrice - boxSellPrice)` (میزان ضرر هر باکس)
     - `totalPacketsBought = totalBoxesBought * packetsPerBox`
     - `totalPacketsSoldAll = (boxesSold * packetsPerBox) + packetsSold`
     - `remainingTotalPackets = Math.max(0, totalPacketsBought - totalPacketsSoldAll)`
     - `remainingFullBoxes = Math.floor(remainingTotalPackets / packetsPerBox)` (تعداد باکس‌های موجود)
     - `remainingLoosePackets = remainingTotalPackets % packetsPerBox` (پاکت‌های باز موجود)
     - `totalPurchaseCost = totalBoxesBought * boxBuyPrice` (میزان خرید کل)
     - `totalSalesRevenue = (boxesSold * boxSellPrice) + (packetsSold * packetSellPrice)` (میزان فروش کل)
     - `costOfGoodsSold = (boxesSold * boxBuyPrice) + (packetsSold * packetBuyPrice)`
     - `netRealizedProfitOrLoss = totalSalesRevenue - costOfGoodsSold` (سود یا ضرر خالص کل)

3. **معماری ناوبری (Sidebar Navigation):**
   - تمام صفحات باید در یک **سایدبار سمت راست (تاشو در دسکتاپ و کشویی در موبایل)** قرار بگیرند که شامل ۳ بخش است:
     1. **صفحات اصلی:** ویترین اصلی (نمای کارتی)، جدول کل موجودی انبار، دکمه افزودن سیگار جدید.
     2. **داشبورد ادمین (مدیریت کل):** تحلیل مالی و رتبه‌بندی، ویرایش سریع و گروهی قیمت‌ها (Bulk Editor)، دفتر کل تراکنش‌ها، نقشه راه ۴ فاز، پشتیبان‌گیری JSON.
     3. **داشبورد اختصاصی تک‌تک سیگارها:** لیست پویا از تمام برندهای سیگار که با کلیک روی هر کدام، داشبورد اختصاصی همان سیگار باز می‌شود و کاربر می‌تواند تاریخ شمسی و تعداد فروش هر باکس یا پاکت را ثبت و مشاهده کند.

---

## 🏗️ معماری بهینه پروژه (System Architecture)

این پروژه بر پایه معماری **Local-First Modular Architecture** طراحی شده است تا هم در فاز ۱ به صورت کاملاً آفلاین و بدون سرور کار کند و هم در فاز ۳ به سادگی به بک‌اند PostgreSQL متصل شود.

```
cigarette-accounting-app/
├── docs/                              # فایل‌های JSON مشخصات فازها و UI برای OpenCode
│   ├── ui_design_system_schema.json   # کد JSON کامل سیستم طراحی و رابط کاربری
│   ├── phase1_mvp_local.json          # مشخصات و تسک‌های فاز ۱ (MVP آفلاین)
│   ├── phase2_pwa_pos_barcode.json    # مشخصات و تسک‌های فاز ۲ (PWA و بارکدخوان)
│   ├── phase3_backend_cloud_fifo.json # مشخصات و تسک‌های فاز ۳ (بک‌اند و FIFO)
│   └── phase4_bi_multibranch_bot.json # مشخصات و تسک‌های فاز ۴ (هوش تجاری و بات)
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx            # سایدبار راست‌چین شامل صفحات، ادمین و لیست سیگارها
│   │   │   └── Header.tsx             # هدر پویا همراه با دکمه‌های عملیات سریع
│   │   ├── storefront/
│   │   │   ├── SummaryKpiCards.tsx    # ۴ کارت اصلی (خرید کل، فروش کل، سود کل، موجودی کل)
│   │   │   ├── CigaretteCard.tsx      # کارت هر سیگار با سود/ضرر باکس و پاکت
│   │   │   └── InventoryTable.tsx     # نمای جدولی کل سیگارها
│   │   ├── brand-dashboard/
│   │   │   ├── BrandDetailView.tsx    # داشبورد اختصاصی هر سیگار
│   │   │   ├── BrandTxHistory.tsx     # جدول تاریخچه فروش باکس و پاکت با تاریخ شمسی
│   │   │   └── DailySalesSummary.tsx  # خلاصه فروش روزانه به تفکیک تاریخ
│   │   ├── admin/
│   │   │   ├── AdminAnalytics.tsx     # تحلیل حاشیه سود، خواب سرمایه و هشدار کسری
│   │   │   ├── BulkPriceEditor.tsx    # جدول ویرایش گروهی قیمت خرید و فروش
│   │   │   ├── GlobalLedger.tsx       # دفتر کل تراکنش‌های همه سیگارها
│   │   │   └── BackupRestore.tsx      # خروجی و ورودی فایل JSON
│   │   └── modals/
│   │       ├── ProductFormModal.tsx   # مودال افزودن سیگار با قالب آماده و پیش‌نمایش زنده سود
│   │       └── TransactionModal.tsx   # مودال ثبت فروش باکس/پاکت با تاریخ شمسی و ساعت
│   ├── utils/
│   │   ├── calculations.ts            # موتور محاسبه باکس، پاکت، سود و ضرر
│   │   └── persianDate.ts             # توابع تاریخ شمسی و اعداد فارسی
│   └── App.tsx
├── package.json
└── README.md
```

---

## 🚀 نقشه راه ۴ فاز پروژه (کدام فاز را اول به OpenCode بدهیم؟)

| فاز | عنوان فاز | فایل JSON مرجع | اولویت اجرا |
| :--- | :--- | :--- | :--- |
| **فاز ۱** | **نسخه پایه و آفلاین تک‌فروشگاهی (MVP)** | `phase1_mvp_local.json` | **اولین فاز (شروع فوری)** |
| **فاز ۲** | **اپلیکیشن نصبی (PWA/Desktop)، بارکدخوان و فاکتور** | `phase2_pwa_pos_barcode.json` | گام دوم |
| **فاز ۳** | **بک‌اند ابری، PostgreSQL و حسابداری پارت خرید (FIFO)** | `phase3_backend_cloud_fifo.json` | گام سوم |
| **فاز ۴** | **هوش تجاری (BI)، چندشعبه‌ای و ربات تلگرام** | `phase4_bi_multibranch_bot.json` | گام چهارم |

---

## 💻 پرامپت‌های آماده برای دادن به OpenCode

وقتی فایل‌های این پروژه را در پوشه کاری خود قرار دادید، کافیست یکی از دستورات زیر را به **OpenCode** بدهید:

### ۱. دستور شروع و ساخت فاز ۱ (پیشنهادی):
> `Read README.md, ui_design_system_schema.json, and phase1_mvp_local.json. Scaffold and implement Phase 1 completely using React, TypeScript, Tailwind CSS (RTL, Vazirmatn font), and Lucide icons. Make sure the right-hand collapsible sidebar includes all main pages, Admin Dashboard sub-pages, and individual cigarette dashboards with Persian date transaction logging.`

### ۲. دستور ارتقا به فاز ۲ (بارکدخوان و فاکتور):
> `Read phase2_pwa_pos_barcode.json. Upgrade the existing Phase 1 application to support dual barcodes (box barcode and pack barcode), multi-item POS invoice printing (80mm thermal receipt), customer credit/debt ledger, and PWA offline installation.`

### ۳. دستور ارتقا به فاز ۳ (بک‌اند و دیتابیس):
> `Read phase3_backend_cloud_fifo.json. Generate the PostgreSQL schema, Prisma models, and NestJS REST API endpoints for FIFO inventory batching and role-based access control.`