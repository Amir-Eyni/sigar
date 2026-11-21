{
  "phaseNumber": 2,
  "phaseCode": "PHASE_2_PWA_POS_BARCODE",
  "targetAgent": "OpenCode",
  "phaseTitle": "تبدیل به اپلیکیشن نصبی (PWA/Desktop)، اتصال بارکدخوان و صدور فاکتور",
  "estimatedDuration": "2 تا 3 هفته",
  "executionPriority": "SECOND_PRIORITY (پس از تکمیل فاز ۱)",
  "objective": "افزایش سرعت صندوق‌داری در مغازه یا عمده‌فروشی با اسکن بارکد باکس/پاکت، چاپ فاکتور حرارتی، قابلیت نصب روی موبایل و ویندوز بدون اینترنت و مدیریت نسیه مشتریان.",
  "techStack": {
    "pwa": "Vite PWA Plugin (Service Workers + Web Manifest)",
    "desktopPackaging": "Tauri (Rust-based lightweight .exe installer)",
    "offlineDatabase": "Dexie.js (IndexedDB wrapper with transactional support)",
    "barcodeScanner": "USB HID Barcode Listener + html5-qrcode (Mobile Camera)",
    "printing": "React-to-Print (80mm Thermal Receipt format)",
    "excelExport": "SheetJS (xlsx)"
  },
  "openCodeImplementationSteps": [
    "Step 1: Migrate storage layer from LocalStorage to Dexie.js (IndexedDB) for large transaction history support.",
    "Step 2: Add barcodeBox and barcodePack fields to BrandEntity and ProductFormModal.",
    "Step 3: Implement a global USB barcode scanner listener hook that detects EAN-13 scans and automatically adds a Box or Pack to the current sale invoice.",
    "Step 4: Create a Multi-Item POS Cart & Thermal Receipt Print view (80mm layout).",
    "Step 5: Add Customer Credit/Debt Ledger (حساب دفتری و نسیه مشتریان) to sidebar navigation.",
    "Step 6: Configure vite-plugin-pwa for offline installation on Android, iOS, and Desktop."
  ],
  "coreModules": [
    {
      "moduleId": "MOD_201",
      "name": "سیستم دو بارکده (Dual-Barcode POS System)",
      "features": [
        "ثبت بارکد اختصاصی برای «باکس» و بارکد مجزا برای «پاکت تکی» هر برند",
        "تشخیص خودکار نوع فروش (باکس یا پاکت) به محض اسکن بارکد با دستگاه بارکدخوان مغازه",
        "اسکن بارکد با دوربین موبایل برای فروشندگان سیار"
      ]
    },
    {
      "moduleId": "MOD_202",
      "name": "سبد خرید چندقلمی و چاپ فاکتور (Multi-Item Invoice)",
      "features": [
        "امکان فروش همزمان چند برند سیگار در یک فاکتور واحد",
        "صدور فاکتور چاپی مناسب فیش‌پرینترهای حرارتی ۸ سانتی‌متری",
        "اشتراک‌گذاری تصویر فاکتور در واتساپ یا تلگرام برای مشتری عمده"
      ]
    },
    {
      "moduleId": "MOD_203",
      "name": "مدیریت مشتریان و حساب دفتری / نسیه (Customer Credit Ledger)",
      "features": [
        "ثبت لیست مشتریان ثابت (سوپرمارکت‌ها یا خریداران عمده)",
        "ثبت فروش به صورت نقد، کارتخوان یا نسیه (حساب دفتری)",
        "نمایش مانده بدهی هر مشتری و تاریخ سررسید تسویه"
      ]
    }
  ],
  "schemaExtensions": {
    "BrandBarcodeExtension": {
      "barcodeBox": "string (EAN-13 barcode on outer carton)",
      "barcodePack": "string (EAN-13 barcode on single pack)",
      "minBoxAlertThreshold": "number (custom alert threshold per brand)"
    },
    "CustomerEntity": {
      "customerId": "string",
      "fullName": "string",
      "phone": "string",
      "shopName": "string",
      "totalDebt": "number",
      "lastTransactionDate": "string"
    },
    "InvoiceEntity": {
      "invoiceNumber": "number",
      "customerId": "string | null",
      "persianDate": "string",
      "paymentStatus": "'PAID_CASH' | 'PAID_POS' | 'CREDIT_DEBT' | 'PARTIAL'",
      "items": [
        {
          "brandId": "string",
          "saleType": "'BOX' | 'PACK'",
          "qty": "number",
          "unitPrice": "number",
          "unitCost": "number"
        }
      ],
      "discountAmount": "number",
      "totalPayable": "number",
      "netInvoiceProfit": "number"
    }
  }
}