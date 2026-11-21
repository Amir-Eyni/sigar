{
  "schemaVersion": "2.0.0",
  "targetAgent": "OpenCode",
  "projectMeta": {
    "appName": "سامانه هوشمند حسابداری و انبارداری سیگار",
    "direction": "rtl",
    "language": "fa-IR",
    "currency": "Toman (تومان)",
    "fontFamily": "Vazirmatn, Tahoma, sans-serif",
    "responsiveStrategy": "Mobile-First + Collapsible Right Sidebar on Desktop"
  },
  "colorPalette": {
    "darkMode": {
      "appBackground": "#020617",
      "sidebarBackground": "#0f172a",
      "cardSurface": "#0f172a",
      "border": "#1e293b",
      "textPrimary": "#f1f5f9",
      "textSecondary": "#94a3b8"
    },
    "lightMode": {
      "appBackground": "#f8fafc",
      "sidebarBackground": "#ffffff",
      "cardSurface": "#ffffff",
      "border": "#e2e8f0",
      "textPrimary": "#1e293b",
      "textSecondary": "#64748b"
    },
    "semanticColors": {
      "primaryAction": "#f59e0b",
      "adminAccent": "#9333ea",
      "profitPositive": "#10b981",
      "lossNegative": "#f43f5e",
      "purchaseCapital": "#3b82f6",
      "inventoryStock": "#a855f7"
    },
    "brandCardThemes": [
      { "id": "from-amber-500 to-orange-600", "label": "طلایی / نارنجی (مارلبرو)" },
      { "id": "from-rose-500 to-red-600", "label": "قرمز (وینستون قرمز)" },
      { "id": "from-blue-500 to-indigo-600", "label": "آبی کلاسیک (وینستون آبی)" },
      { "id": "from-emerald-500 to-teal-600", "label": "سبز زمردی (بهمن)" },
      { "id": "from-purple-500 to-pink-600", "label": "بنفش / صورتی (مونتانا)" },
      { "id": "from-slate-500 to-slate-700", "label": "نقره‌ای / دودی (کنت)" }
    ]
  },
  "sidebarNavigation": {
    "position": "Right (RTL Sticky Collapsible Sidebar + Mobile Drawer)",
    "widthExpanded": "w-72 (288px)",
    "widthCollapsed": "w-20 (80px icon-only mode)",
    "groups": [
      {
        "groupId": "main_pages",
        "groupTitle": "صفحات اصلی",
        "items": [
          { "id": "overview_grid", "label": "ویترین اصلی (کارتی)", "icon": "Home" },
          { "id": "overview_table", "label": "جدول کل موجودی انبار", "icon": "List" },
          { "id": "add_new_cigarette", "label": "+ افزودن سیگار جدید", "icon": "PlusCircle" }
        ]
      },
      {
        "groupId": "admin_pages",
        "groupTitle": "داشبورد ادمین (مدیریت کل)",
        "items": [
          { "id": "analytics", "label": "تحلیل مالی و رتبه‌بندی", "icon": "BarChart3" },
          { "id": "bulk_edit", "label": "ویرایش سریع قیمت‌ها", "icon": "Edit3" },
          { "id": "all_transactions", "label": "دفتر کل تراکنش‌ها", "icon": "History" },
          { "id": "roadmap", "label": "نقشه راه ۴ فاز (JSON)", "icon": "Rocket" },
          { "id": "backup", "label": "پشتیبان‌گیری و بازیابی", "icon": "Archive" }
        ]
      },
      {
        "groupId": "cigarette_dashboards",
        "groupTitle": "داشبورد اختصاصی سیگارها",
        "dynamicList": "Renders each cigarette brand with its color indicator and remaining full boxes badge"
      }
    ],
    "footer": [
      "خلاصه موجودی کل باکس و سود خالص کل",
      "دکمه تغییر تم روشن / تاریک",
      "دکمه بازنشانی به داده‌های نمونه"
    ]
  },
  "viewsAndScreens": {
    "1_MainStorefrontView": {
      "topSummaryCards": [
        {
          "id": "kpi_total_purchase",
          "title": "میزان خرید کل (سرمایه)",
          "formula": "SUM(totalBoxesBought * boxBuyPrice)",
          "subMetric": "کل باکس خریداری شده"
        },
        {
          "id": "kpi_total_sales",
          "title": "میزان فروش کل (باکس + پاکت)",
          "formula": "SUM(boxesSold * boxSellPrice + packetsSold * packetSellPrice)",
          "subMetric": "تفکیک فروش باکس و فروش پاکت"
        },
        {
          "id": "kpi_net_profit_loss",
          "title": "تراز سود و ضرر خالص کل",
          "formula": "totalSales - costOfGoodsSold",
          "subMetric": "تفکیک مجموع سود و مجموع ضرر"
        },
        {
          "id": "kpi_inventory_stock",
          "title": "موجودی کل انبار و فروش‌رفته",
          "formula": "SUM(remainingFullBoxes) + SUM(remainingLoosePackets)",
          "subMetric": "تعداد کل باکس و پاکت فروخته شده"
        }
      ],
      "cigaretteCardComponent": {
        "metricsDisplayed": [
          "قیمت خرید عمده باکس (boxBuyPrice)",
          "قیمت فروش هر باکس (boxSellPrice)",
          "میزان سود هر باکس (profitPerBox)",
          "میزان ضرر هر باکس (lossPerBox)",
          "قیمت خرید هر پاکت (packetBuyPrice)",
          "قیمت فروش هر پاکت (packetSellPrice)",
          "تعداد پاکت فروخته شده (packetsSold)",
          "تعداد باکس‌های موجود (remainingFullBoxes + remainingLoosePackets)",
          "تعداد باکس‌های فروخته شده (boxesSold)",
          "فروش کل این سیگار (totalSalesRevenue)"
        ],
        "quickActionButtons": [
          "+ فروش باکس (با تاریخ)",
          "+ فروش پاکت",
          "+ شارژ انبار",
          "مشاهده داشبورد اختصاصی"
        ]
      }
    },
    "2_DedicatedCigaretteDashboardView": {
      "description": "صفحه اختصاصی برای هر برند سیگار شامل آمار انبار، سود و تاریخچه فروش با تاریخ شمسی",
      "sections": [
        "هدر اختصاصی برند با هشدار کسری موجودی و دکمه‌های ثبت سریع",
        "۴ کارت آماری اختصاصی آن سیگار (درصد موجودی انبار، تعداد باکس و پاکت فروخته شده، تحلیل قیمت هر ۱ باکس، تراز مالی کل آن سیگار)",
        "جدول تاریخچه تراکنش‌های فروش باکس، پاکت و شارژ انبار با فیلتر و جستجوی تاریخ شمسی و قابلیت حذف رکورد (همراه با بازگشت خودکار موجودی)",
        "خلاصه فروش روزانه به تفکیک تاریخ شمسی (Daily Sales Summary)"
      ]
    },
    "3_AdminDashboardView": {
      "subViews": [
        "تحلیل مالی، درصد حاشیه سود کل، ارزش ریالی موجودی فعلی انبار، رتبه‌بندی سودآورترین سیگارها و هشدار کسری موجودی",
        "جدول ویرایش سریع و گروهی قیمت خرید عمده باکس، فروش باکس، فروش پاکت و موجودی کل (Bulk Price Editor)",
        "دفتر کل تراکنش‌های همه سیگارها با فیلتر برند و نوع عملیات",
        "نقشه راه ۴ فاز پروژه با قابلیت دانلود مستقیم فایل JSON هر فاز",
        "پشتیبان‌گیری (Export JSON) و بازیابی اطلاعات (Import JSON)"
      ]
    }
  },
  "modals": {
    "TransactionLoggingModal": {
      "fields": [
        "type ('box_sale' | 'pack_sale' | 'box_buy')",
        "qty (تعداد باکس یا پاکت با دکمه‌های سریع ۱، ۲، ۵، ۱۰، ۲۰)",
        "unitPrice (قیمت واحد در لحظه معامله)",
        "date (تاریخ شمسی همراه با دکمه‌های سریع امروز و دیروز)",
        "time (ساعت ثبت)",
        "note (نام مشتری یا توضیحات فاکتور)"
      ]
    },
    "OptimizedProductModal": {
      "features": [
        "نوار انتخاب سریع برندهای معروف با یک کلیک (Preset Cigarettes)",
        "انتخاب تعداد پاکت در هر باکس (۱۰ یا ۲۰) و رنگ تم کارت",
        "دکمه‌های افزایش سریع قیمت (+۱۰ هزار، +۳۰ هزار، +۵۰ هزار)",
        "محاسبه خودکار قیمت خرید هر پاکت از روی قیمت خرید باکس",
        "باکس پیش‌نمایش زنده سرمایه، فروش کل و سود خالص هر باکس در پایین فرم"
      ]
    }
  }
}