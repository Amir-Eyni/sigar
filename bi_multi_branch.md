{
  "phaseNumber": 4,
  "phaseCode": "PHASE_4_BI_MULTIBRANCH_BOT",
  "targetAgent": "OpenCode",
  "phaseTitle": "هوش تجاری (BI)، مدیریت چندشعبه‌ای / پخش مویرگی و ربات گزارش‌گیر تلگرام",
  "estimatedDuration": "3 تا 4 هفته",
  "executionPriority": "FOURTH_PRIORITY (نسخه تجاری SaaS و پخش مویرگی)",
  "objective": "تبدیل نرم‌افزار به یک پلتفرم تجاری برای شرکت‌های پخش دخانیات، عمده‌فروشان بزرگ و فروشگاه‌های زنجیره‌ای با پیش‌بینی هوشمند سفارش و گزارش‌دهی خودکار شبانه.",
  "techStack": {
    "multiTenancy": "PostgreSQL Row-Level Security (RLS) for Multi-Shop / Multi-Branch",
    "analyticsAndCharts": "Recharts + Apache ECharts",
    "notificationBot": "Telegram Bot API / SMS Gateway (Kavenegar)",
    "deployment": "Docker + Nginx + CI/CD (GitHub Actions)"
  },
  "openCodeImplementationSteps": [
    "Step 1: Add Warehouse / Branch entity (انبار مرکزی، مغازه، ماشین پخش ویزیتور) and stock transfer transactions.",
    "Step 2: Implement Burn-Rate & Smart Reorder prediction algorithm based on 30-day moving average of box/pack sales.",
    "Step 3: Build interactive BI charts (Daily Revenue vs Profit, Brand Share Pie Chart, Dead-Stock Alert).",
    "Step 4: Build scheduled cron job at 23:00 every night to send daily accounting summary payload to shop owner's Telegram Bot."
  ],
  "coreModules": [
    {
      "moduleId": "MOD_401",
      "name": "مدیریت چند انبار، چند شعبه و ویزیتورها (Multi-Warehouse & Van Sales)",
      "features": [
        "تعریف انبار مرکزی و انبار مغازه یا ماشین‌های پخش (ویزیتورها)",
        "حواله انتقال باکس سیگار از انبار مرکزی به مغازه یا ویزیتور",
        "مشاهده موجودی و فروش هر شعبه به صورت تفکیک‌شده و تجمیعی در داشبورد ادمین"
      ]
    },
    {
      "moduleId": "MOD_402",
      "name": "هوش مصنوعی پیش‌بینی خرید و تحلیل خواب سرمایه (Smart Reorder & Dead-Stock AI)",
      "features": [
        "محاسبه میانگین فروش روزانه هر برند سیگار (Burn Rate)",
        "پیش‌بینی دقیق تاریخ اتمام موجودی هر سیگار (مثلاً: موجودی وینستون قرمز تا ۴ روز دیگر تمام می‌شود)",
        "شناسایی سیگارهای کم‌فروش که باعث خواب سرمایه در انبار شده‌اند"
      ]
    },
    {
      "moduleId": "MOD_403",
      "name": "ربات تلگرام و پیامک گزارش شبانه مدیریت (Automated Nightly Report Bot)",
      "features": [
        "ارسال خودکار خلاصه حسابداری هر شب ساعت ۲۳ به تلگرام یا موبایل صاحب فروشگاه",
        "شامل: کل فروش امروز (باکس و پاکت)، سود خالص امروز، و لیست سیگارهایی که فردا باید خریداری شوند",
        "هشدار لحظه‌ای در صورت ثبت فروش با ضرر یا تغییر قیمت توسط صندوقدار"
      ]
    }
  ],
  "sampleNightlyReportPayload": {
    "reportDate": "۱۴۰۵/۰۸/۱۹",
    "shopName": "پخش دخانیات مرکزی",
    "metrics": {
      "todayBoxesSold": 85,
      "todayPacketsSold": 140,
      "todayTotalRevenue": 64200000,
      "todayNetProfit": 6850000,
      "totalInventoryValue": 312000000
    },
    "topSellingBrandToday": {
      "name": "وینستون قرمز",
      "boxesSold": 32,
      "profit": 1920000
    },
    "urgentReorderAlerts": [
      {
        "brandName": "بهمن کوچک",
        "remainingFullBoxes": 3,
        "estimatedDaysLeft": 1,
        "recommendedOrderBoxes": 50
      }
    ]
  }
}