# 🚬 سامانه جامع حسابداری، انبارداری و هوش تجاری سیگار (Sigar Accounting ERP)

<div align="center">

![React](https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![NestJS](https://img.shields.io/badge/NestJS_10-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma_5-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![PWA](https://img.shields.io/badge/PWA_Ready-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-07405E?style=for-the-badge&logo=sqlite&logoColor=white)

**سامانه تخصصی و پیشرفته حسابداری، انبارداری، صندوق فروشگاهی (POS) و تحلیل مالی (BI) ویژه صنف دخانیات و فروشگاه‌های سیگار**

[امکانات کلیدی](#-امکانات-و-قابلیت‌های-اصلی) •
[معماری و تکنولوژی‌ها](#-معماری-و-فناوری‌های-به‌کاررفته) •
[راه‌اندازی محلی](#-راهنمای-راه‌اندازی-محیط-توسعه-محلی) •
[استقرار در پروداکشن](#-راهنمای-استقرار-در-سرور-تولید-production-deployment) •
[حساب‌های کاربری پیش‌فرض](#-حساب‌های-کاربری-پیش‌فرض-سیستم)

</div>

---

## 📌 معرفی پروژه

مدیریت زنجیره تامین، موجودی انبار و حسابداری در صنف دخانیات به دلیل **واحدهای دوگانه (باکس / پاکت)**، نوسانات دائمی قیمت خرید، گردش مالی بالا و ضرورت محاسبه سود بر مبنای **اولین صادره از اولین وارده (FIFO)**، نیازمند ابزاری اختصاصی و بدون خطا است. 

این پروژه یک نرم‌افزار سازمانی مدرن (Full-Stack ERP/PWA) است که معماری فرانت‌اند واکنشی و آفلاین‌محور (**Offline-First با Dexie.js**) را با قدرت و امنیت بک‌اند سازمانی (**NestJS + Prisma + JWT + RBAC**) ترکیب کرده و از دیتابیس محلی **SQLite** برای توسعه سریع و **PostgreSQL** برای محیط پروداکشن پشتیبانی می‌کند.

---

## ✨ امکانات و قابلیت‌های اصلی

### ۱. موتور حسابداری دقیق و سیستم FIFO
- تبدیل خودکار باکس به پاکت (مثلاً ۱۰ یا ۲۰ پاکت در هر باکس) و نگهداری مستقل بچ‌های خرید (`PurchaseBatch`).
- محاسبه بهای تمام‌شده کالای فروش‌رفته (COGS) و سود خالص واقعی با استهلاک لایه‌ای بچ‌های خرید قدیمی‌تر (First-In, First-Out).
- بازگشت خودکار و دقیق موجودی به دسته‌های خرید در صورت حذف یا ابطال هر فاکتور یا تراکنش (Stock & Cost Rollback).

### ۲. صندوق فروشگاهی سریع (POS) و صدور فاکتور
- اسکن دوگانه بارکد استاندارد EAN-13 برای باکس و پاکت و نرمال‌سازی خودکار ارقام فارسی کیبورد.
- کاتالوگ فروش سریع با انتخاب لمسی اقلام، اعمال تخفیف ریالی و ثبت توضیحات.
- انواع روش‌های تسویه: **نقدی، کارت‌خوان (POS)، نسیه دفتری و پرداخت ترکیبی (Partial)**.
- پیش‌نمایش و چاپ فیش استاندارد ۸۰ میلی‌متری حرارتی (Thermal Receipt) با **رعایت کامل امنیت داده: سود خالص فروشگاه به هیچ عنوان روی فیش مشتری چاپ نمی‌شود**.
- امکان خروجی مستقیم تصویر رسید با فرمت PNG جهت ارسال در شبکه‌های اجتماعی (تلگرام/واتساپ).

### ۳. مدیریت چند انبار و حواله انتقال بین‌انباری
- تفکیک شفاف موجودی «انبار مرکزی» (دپو و مرکز پخش) از «فروشگاه / ویترین» (کانتر فروش).
- امکان تعریف انبارهای نامحدود، ویرایش و حذف انبارهای سفارشی.
- ثبت حواله رسمی انتقال بین‌انبار با اعتبارسنجی سقف موجودی و حفظ دقیق پایه‌های بهای تمام‌شده FIFO در انبار مقصد.

### ۴. دفتر حساب مشتریان و حساب نسیه
- ثبت کاردکس بدهی، سقف اعتبار و تاریخ سررسید مشتریان همراه با شماره تماس و آدرس.
- ثبت پرداخت‌های اقساطی/تسویه بدهی و محاسبه لحظه‌ای مانده بدهی کل.
- خروجی اکسل کامل گزارش مانده بدهی مشتریان.

### ۵. تحلیل مالی و هوش تجاری (BI & Analytics)
- رده‌بندی سبد کالا به شیوه **ABC Analysis** (کالاهای حیاتی A، با سودآوری متوسط B و حاشیه‌ای C).
- محاسبه نرخ فرسایش انبار و روزهای باقی‌مانده تا اتمام موجودی (Burn Rate & Days of Stock).
- نمودارهای تعاملی پیشرفته با Recharts (روند فروش روزانه، ترکیب روش‌های تسویه، سهم انبارها).
- شناسایی ۵ بدهکار بزرگ با بیشترین میزان ریسک اعتباری.

### ۶. سطوح دسترسی مبتنی بر نقش (RBAC)
- **مدیر کل (ADMIN):** دسترسی کامل به تمامی ماژول‌ها، تحلیل مالی BI، ویرایش قیمت‌ها، پشتیبان‌گیری و تعریف انبار.
- **صندوق‌دار (CASHIER):** دسترسی ویژه به صندوق فروش POS، صدور و مشاهده فاکتورها، کاردکس مشتریان و نمای ویترین.
- **انباردار (WAREHOUSE):** دسترسی اختصاصی به مدیریت انبارها، صدور حواله، ثبت خرید و شارژ موجودی.

### ۷. پایداری، پشتیبان‌گیری و حالت آفلاین (Offline-First)
- قابلیت نصب در قالب Progressive Web App (PWA) با Service Worker فعال.
- کش محلی و ذخیره‌سازی ابری IndexedDB با دیتابیس Dexie جهت کارکرد پایدار حتی هنگام قطعی موقت اینترنت.
- پشتیبان‌گیری جامع به صورت فایل JSON و بازیابی اتمیک داده‌ها.

---

## 🛠 معماری و فناوری‌های به‌کاررفته

```mermaid
graph TD
    Client["React 18 + Vite (PWA)\nTailwindCSS | Zustand | Recharts"]
    IndexedDB[("Dexie.js / IndexedDB\nOffline-First Storage")]
    API_Gateway["NestJS API Gateway (:3000)\nJWT Auth & RBAC Guards"]
    Prisma["Prisma ORM (v5)\nStrict FIFO Engine"]
    DB_Local[("SQLite (dev.db)\nLocal Development")]
    DB_Prod[("PostgreSQL\nRailway Production")]

    Client <-->|Local Cache| IndexedDB
    Client <-->|REST API / CORS| API_Gateway
    API_Gateway <--> Prisma
    Prisma -.->|Local Env| DB_Local
    Prisma -.->|Production Env| DB_Prod
```

| لایه | فناوری‌ها و کتابخانه‌ها |
| :--- | :--- |
| **Frontend UI/UX** | React 18, TypeScript, Tailwind CSS, Lucide Icons, Vazirmatn Font |
| **State & Offline Storage** | Zustand, Dexie.js (IndexedDB), Service Worker (Vite PWA) |
| **Data Viz & Export** | Recharts, SheetJS (XLSX), html2canvas, react-to-print |
| **Backend Framework** | NestJS 10, TypeScript, RxJS, Passport.js, JWT, Class-Validator |
| **Database & ORM** | Prisma ORM 5, SQLite (Local Dev), PostgreSQL (Production) |

---

## 🚀 راهنمای راه‌اندازی محیط توسعه محلی

### ۱. پیش‌نیازها
- **Node.js** نسخه `18.x` یا بالاتر (تست‌شده روی Node v20 و v24)
- **npm** نسخه `9.x` یا بالاتر

### ۲. کلون و نصب وابستگی‌ها
ابتدا مخزن را کلون کرده و پکیج‌های فرانت‌اند و بک‌اند را نصب نمایید:

```bash
# نصب پکیج‌های ریشه (فرانت‌اند)
npm install

# نصب پکیج‌های سرور (بک‌اند)
cd backend
npm install
cd ..
```

### ۳. تنظیم فایل‌های محیطی (`.env`)
فایل‌های نمونه را در مسیر ریشه و پوشه بک‌اند کپی کنید:

```bash
# فرانت‌اند
cp .env.example .env

# بک‌اند
cp backend/.env.example backend/.env
```

### ۴. آماده‌سازی دیتابیس و داده‌های اولیه (SQLite)
دستور زیر اسکیما را روی دیتابیس محلی پیاده کرده و داده‌های نمونه استاندارد را ثبت می‌نماید:

```bash
cd backend
npm run prisma:push
npm run seed
cd ..
```

### ۵. اجرای همزمان فرانت‌اند و بک‌اند با یک دستور
با دستور زیر هر دو سرور با قابلیت Hot-Reload به طور همزمان اجرا می‌شوند:

```bash
npm run dev:all
```

- **فرانت‌اند (Vite):** [http://localhost:5173](http://localhost:5173)
- **بک‌اند (NestJS API):** [http://localhost:3000/api/v1](http://localhost:3000/api/v1)

---

## 🔐 حساب‌های کاربری پیش‌فرض سیستم

داده‌های نمونه اولیه شامل سه کاربر با نقش‌های متفاوت جهت تست سناریوهای RBAC است:

| نام کاربری (Username) | کلمه عبور (Password) | نقش کاربری (Role) | حوزه دسترسی |
| :---: | :---: | :---: | :--- |
| **`admin`** | `admin123` | **ADMIN** | مدیر کل (دسترسی به تمامی امکانات و گزارشات) |
| **`cashier`** | `cashier123` | **CASHIER** | صندوق‌دار (صندوق فروش POS، فاکتورها، مشتریان) |
| **`warehouse`** | `warehouse123` | **WAREHOUSE** | انباردار (کاردکس انبارها، ثبت حواله‌ها و خرید) |

---

## ☁️ راهنمای استقرار در سرور تولید (Production Deployment)

این پروژه برای استقرار تفکیک‌شده و با مقیاس‌پذیری بالا (Frontend روی **Vercel** و Backend روی **Railway** با **PostgreSQL**) بهینه‌سازی شده است:

```
┌─────────────────────────┐          ┌────────────────────────────────────────┐
│     Vercel (Frontend)   │ ───────> │       Railway (NestJS + Prisma)        │
│  https://app.vercel.app │  HTTPS   │  https://api.up.railway.app            │
└─────────────────────────┘          └───────────────────┬────────────────────┘
                                                         │ TCP / 5432
                                                         ▼
                                             ┌────────────────────────┐
                                             │ PostgreSQL (Railway)   │
                                             └────────────────────────┘
```

### بخش اول: استقرار بک‌اند روی Railway

۱. در پنل [Railway](https://railway.app)، یک پروژه جدید بسازید و یک سرویس **PostgreSQL** اضافه کنید.
۲. مخزن GitHub را به عنوان یک Service به پروژه متصل کرده و **Root Directory** را روی `/backend` قرار دهید.
۳. در بخش **Variables** متغیرهای زیر را تنظیم کنید:
   - `DATABASE_URL`: متغیر پیش‌فرض اتصال پستگرس (متصل به سرویس دیتابیس پروژه)
   - `JWT_SECRET`: یک رشته امن و طولانی
   - `PORT`: معمولاً مقدار `3000` یا پورت پیش‌فرض Railway
   - `CORS_ORIGIN`: آدرس دامنه فرانت‌اند ورسل شما (مثلاً `https://sigar-app.vercel.app`)
۴. در بخش **Build & Deploy**:
   - دستور بیلد: `npm run prisma:generate:pg && npm run build`
   - دستور استقرار و اعمال اسکیما در هنگام شروع: `npm run prisma:push:pg && npm run start:prod`

### بخش دوم: استقرار فرانت‌اند روی Vercel

۱. مخزن پروژه را در پنل [Vercel](https://vercel.com) ایمپورت نمایید.
۲. **Framework Preset** به صورت خودکار `Vite` شناسایی می‌شود.
۳. در بخش **Environment Variables**:
   - `VITE_API_BASE_URL`: آدرس عمومی سرویس بک‌اند ریلوِی (مثلاً `https://sigar-backend.up.railway.app/api/v1`)
۴. فایل کانفیگ [vercel.json](file:///c:/Users/k3605/OneDrive/Desktop/sigar/vercel.json) از قبل در ریشه پروژه قرار دارد که مسیریابی صفحات تک‌صفحه‌ای (SPA Fallback) را به درستی هدایت می‌کند.
۵. دکمه **Deploy** را بزنید تا برنامه در شبکه جهانی لبه (CDN Edge) مستقر گردد.

---

## 🧪 دستورات تست و اعتبارسنجی کیفیت کد

پروژه مجهز به تست‌های جامع تایید هویت، موتور FIFO، عدم نشت سود در فیش و اعتبارسنجی تایپ‌اسکریپت است:

```bash
# اعتبارسنجی سیستم تایپ فرانت‌اند
npm run typecheck

# اجرای تست‌های یکپارچه و منطق مالی (۱۷ تست جامع)
npm test

# بیلد نهایی و تست بسته‌بندی پروداکشن کلاینت
npm run build

# بیلد نهایی سرور بک‌اند
npm --prefix backend run build
```

---

## 📄 ساختار مخزن پروژه

```text
sigar/
├── src/                      # سورس کلاینت React
│   ├── components/           # کامپوننت‌های ماژولار (POS, BI, انبارها, ویترین)
│   ├── lib/                  # منطق‌های محاسباتی FIFO، اکسل و تقویم شمسی
│   ├── store/                # مدیریت استیت سراسری (Zustand)
│   ├── db/                   # لایه پایگاه‌داده محلی IndexedDB (Dexie)
│   └── api.ts                # لایه کلاینت ارتباط با REST API سرور
├── backend/                  # سورس سرور NestJS
│   ├── prisma/
│   │   ├── schema.prisma            # اسکیمای سازگار با دیتابیس محلی SQLite
│   │   ├── schema.postgresql.prisma # اسکیمای سازگار با دیتابیس پروداکشن PostgreSQL
│   │   └── seed.ts                  # اسکریپت داده‌های آزمایشی استاندارد
│   └── src/
│       ├── auth/             # ماژول احراز هویت JWT و گارد RBAC
│       ├── brands/           # ماژول برندها و بازنشانی نمونه
│       ├── transactions/     # ماژول تراکنش‌های خرید/فروش با رعایت FIFO
│       ├── warehouses/       # ماژول مدیریت چند انبار
│       ├── stock-transfers/  # ماژول حواله بین‌انبار
│       ├── invoices/         # ماژول فاکتورها و تسویه
│       └── analytics/        # ماژول هوش تجاری و تحلیل‌های مالی BI
├── scripts/                  # اسکریپت‌های تست و اعتبارسنجی سراسری
├── .env.example              # الگوی متغیرهای محیطی کلاینت
├── vercel.json               # تنظیمات بازنویسی مسیرهای ورسل (SPA Rewrites)
└── package.json              # اسکریپت‌های هماهنگ‌سازی محیط توسعه
```

---

## ☁️ استقرار آنلاین روی Vercel

نسخه Production پروژه به‌صورت فول‌استک روی Vercel بالا آمده است:

| بخش | آدرس |
|---|---|
| اپلیکیشن | https://sigar-six.vercel.app |
| API | https://sigar-six.vercel.app/api/v1 |
| دیتابیس | Prisma Postgres (متصل به پروژه Vercel) |

معماری استقرار:

```text
Vercel
├── dist/                     # خروجی استاتیک Vite (SPA + PWA)
├── api/index.js              # تنها Serverless Function پروژه
│   └── backend/dist/...      # اپلیکیشن NestJS کامپایل‌شده (Cold Start یک‌باره)
└── /api/v1/*                 # با Rewrite به همان Function هدایت می‌شود
```

نکات مهم:

- تمام مسیرهای `/api/v1/*` در `vercel.json` به یک Function واحد rewrite می‌شوند؛ چون Vercel Functions از catch-all واقعی (`[...path]`) برای چند سطح پشتیبانی نمی‌کند.
- ریشه پروژه در تنظیمات Vercel باید خالی (`.`) باشد، نه `backend`.
- متغیرهای محیطی ضروری: `DATABASE_URL` (از Integration دیتابیس)، `JWT_SECRET`، `CORS_ORIGIN` و `VITE_API_BASE_URL=/api/v1`.
- اسکریپت `backend/scripts/deploy-setup.js` در زمان Build اسکیمای Postgres را همگام می‌کند و فقط در صورت خالی بودن دیتابیس، داده‌های اولیه را می‌کارَد (تکرار در دیپلوی‌های بعدی بی‌خطر است).
- در محیط آنلاین، کلاینت به‌صورت same-origin به `/api/v1` وصل می‌شود؛ در محیط لوکال به `http://localhost:3000/api/v1`.

انتشار دستی:

```bash
npx vercel deploy --prod
```

### ورود و ساخت حساب کاربری

- ورود اجباری است؛ اگر نشست فعالی وجود نداشته باشد، صفحه ورود/ثبت‌نام نمایش داده می‌شود و بخش‌های داخلی باز نمی‌شوند.
- هر کاربر می‌تواند از تب «ساخت حساب جدید» با نام کاربری، رمز عبور و انتخاب نقش (مدیر سیستم، صندوق‌دار، انباردار) ثبت‌نام کند و بلافاصله وارد شود.
- رمزها با `bcrypt` هش می‌شوند و نشست با JWT هفت‌روزه حفظ می‌شود؛ توکن منقضی کاربر را به صفحه ورود برمی‌گرداند.
- نقش کاربر فقط از حساب او خوانده می‌شود و انتخاب‌گر نقش محلی قبلی حذف شده است.
- برای بهره‌برداری واقعی، بهتر است اجازه ثبت‌نام با نقش «مدیر سیستم» فقط توسط مدیر انجام شود.

---

## ⚖️ مجوز استفاده (License)

توسعه‌یافته با بالاترین استانداردهای مهندسی نرم‌افزار، مقیاس‌پذیری و تمیزی کد تحت مجوز [MIT License](LICENSE).
