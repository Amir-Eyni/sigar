export interface PhaseInfo {
  number: number;
  code: string;
  title: string;
  duration: string;
  priority: string;
  status: 'active' | 'planned';
  summary: string;
  tech: string[];
  fileName: string;
}

export const PHASES: PhaseInfo[] = [
  {
    number: 1,
    code: 'PHASE_1_MVP_LOCAL',
    title: 'نسخه پایه و عملیاتی تک‌فروشگاهی (MVP & Local-First)',
    duration: '۲ تا ۳ هفته',
    priority: 'اولویت اول — شروع فوری',
    status: 'active',
    summary:
      'منطق محاسباتی خرید و فروش باکس و پاکت، سود و زیان لحظه‌ای، داشبورد اختصاصی هر سیگار و پنل ادمین، کاملاً آفلاین و بدون سرور.',
    tech: ['React 18', 'Vite', 'TypeScript', 'Tailwind CSS', 'Zustand', 'LocalStorage'],
    fileName: 'phase1_mvp_local.json',
  },
  {
    number: 2,
    code: 'PHASE_2_PWA_POS_BARCODE',
    title: 'اپلیکیشن نصبی (PWA/Desktop)، بارکدخوان و فاکتور',
    duration: '۲ تا ۳ هفته',
    priority: 'گام دوم — پس از تکمیل فاز ۱',
    status: 'planned',
    summary:
      'اسکن بارکد باکس و پاکت، چاپ فاکتور حرارتی ۸۰ میلی‌متری، نصب روی موبایل و ویندوز بدون اینترنت و مدیریت نسیه مشتریان.',
    tech: ['vite-plugin-pwa', 'Tauri', 'Dexie.js', 'html5-qrcode', 'react-to-print', 'SheetJS'],
    fileName: 'phase2_pwa_pos_barcode.json',
  },
  {
    number: 3,
    code: 'PHASE_3_BACKEND_CLOUD_FIFO',
    title: 'بک‌اند ابری، PostgreSQL و حسابداری پارت‌های خرید (FIFO)',
    duration: '۳ تا ۴ هفته',
    priority: 'گام سوم — چند کاربره و نوسان قیمت خرید',
    status: 'planned',
    summary:
      'سرور مرکزی و دیتابیس ACID برای پارت‌های خرید با قیمت‌های متفاوت، همگام‌سازی موبایل و کامپیوتر و مدیریت چند صندوقدار.',
    tech: ['NestJS / Supabase', 'PostgreSQL 16', 'Prisma / Drizzle', 'JWT + OTP', 'Redis', 'TanStack Query'],
    fileName: 'phase3_backend_cloud_fifo.json',
  },
  {
    number: 4,
    code: 'PHASE_4_BI_MULTIBRANCH_BOT',
    title: 'هوش تجاری (BI)، چندشعبه‌ای و ربات گزارش‌گیر تلگرام',
    duration: '۳ تا ۴ هفته',
    priority: 'گام چهارم — نسخه تجاری SaaS',
    status: 'planned',
    summary:
      'چند انبار و ویزیتور، پیش‌بینی هوشمند سفارش، نمودارهای BI و ارسال خودکار گزارش شبانه به تلگرام یا پیامک.',
    tech: ['PostgreSQL RLS', 'Recharts / ECharts', 'Telegram Bot API', 'Kavenegar', 'Docker', 'Nginx'],
    fileName: 'phase4_bi_multibranch_bot.json',
  },
];

export const UI_SCHEMA_FILE = 'ui_design_system_schema.json';

export function phaseDownloadUrl(fileName: string): string {
  return `phases/${fileName}`;
}
