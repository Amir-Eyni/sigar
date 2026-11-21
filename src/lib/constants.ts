import type { ThemeKey, TxType } from '../types';

export const LOW_STOCK_THRESHOLD = 5;

export interface BrandTheme {
  label: string;
  gradient: string;
  dot: string;
  soft: string;
  text: string;
  ring: string;
}

/**
 * Static class strings (never concatenated) so Tailwind's JIT compiler
 * always emits them. The persisted brand only stores the key.
 */
export const BRAND_THEMES: Record<ThemeKey, BrandTheme> = {
  amber: {
    label: 'طلایی / نارنجی (مارلبرو)',
    gradient: 'from-amber-500 to-orange-600',
    dot: 'bg-amber-500',
    soft: 'bg-amber-500/10',
    text: 'text-amber-600 dark:text-amber-400',
    ring: 'ring-amber-500',
  },
  rose: {
    label: 'قرمز (وینستون قرمز)',
    gradient: 'from-rose-500 to-red-600',
    dot: 'bg-rose-500',
    soft: 'bg-rose-500/10',
    text: 'text-rose-600 dark:text-rose-400',
    ring: 'ring-rose-500',
  },
  blue: {
    label: 'آبی کلاسیک (وینستون آبی)',
    gradient: 'from-blue-500 to-indigo-600',
    dot: 'bg-blue-500',
    soft: 'bg-blue-500/10',
    text: 'text-blue-600 dark:text-blue-400',
    ring: 'ring-blue-500',
  },
  emerald: {
    label: 'سبز زمردی (بهمن)',
    gradient: 'from-emerald-500 to-teal-600',
    dot: 'bg-emerald-500',
    soft: 'bg-emerald-500/10',
    text: 'text-emerald-600 dark:text-emerald-400',
    ring: 'ring-emerald-500',
  },
  purple: {
    label: 'بنفش / صورتی (مونتانا)',
    gradient: 'from-purple-500 to-pink-600',
    dot: 'bg-purple-500',
    soft: 'bg-purple-500/10',
    text: 'text-purple-600 dark:text-purple-400',
    ring: 'ring-purple-500',
  },
  slate: {
    label: 'نقره‌ای / دودی (کنت)',
    gradient: 'from-slate-500 to-slate-700',
    dot: 'bg-slate-500',
    soft: 'bg-slate-500/10',
    text: 'text-slate-600 dark:text-slate-300',
    ring: 'ring-slate-500',
  },
};

export const THEME_KEYS: ThemeKey[] = ['amber', 'rose', 'blue', 'emerald', 'purple', 'slate'];

export interface TxTypeMeta {
  label: string;
  short: string;
  tone: 'buy' | 'sale';
  badge: string;
}

export const TX_TYPES: Record<TxType, TxTypeMeta> = {
  box_buy: {
    label: 'شارژ انبار (خرید باکس)',
    short: 'خرید باکس',
    tone: 'buy',
    badge: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  },
  box_sale: {
    label: 'فروش باکس',
    short: 'فروش باکس',
    tone: 'sale',
    badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  pack_sale: {
    label: 'فروش پاکت',
    short: 'فروش پاکت',
    tone: 'sale',
    badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
};

export const TX_TYPE_KEYS: TxType[] = ['box_sale', 'pack_sale', 'box_buy'];

export interface PaymentStatusMeta {
  label: string;
  short: string;
  badge: string;
}

/** Phase 2 — invoice payment statuses from `pwa_pos.md`. */
export const PAYMENT_STATUSES: Record<import('../types').PaymentStatus, PaymentStatusMeta> = {
  PAID_CASH: {
    label: 'نقدی',
    short: 'نقد',
    badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  PAID_POS: {
    label: 'کارتخوان',
    short: 'POS',
    badge: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  },
  CREDIT_DEBT: {
    label: 'نسیه (حساب دفتری)',
    short: 'نسیه',
    badge: 'bg-rose-500/10 text-rose-500',
  },
  PARTIAL: {
    label: 'پرداخت جزئی',
    short: 'جزئی',
    badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
};

export const PAYMENT_STATUS_KEYS: import('../types').PaymentStatus[] = [
  'PAID_CASH',
  'PAID_POS',
  'CREDIT_DEBT',
  'PARTIAL',
];

export interface SaleTypeMeta {
  label: string;
  short: string;
}

/** Phase 2 — dual-barcode POS sale types. */
export const SALE_TYPES: Record<import('../types').SaleType, SaleTypeMeta> = {
  BOX: { label: 'باکس (کارتن)', short: 'باکس' },
  PACK: { label: 'پاکت تکی', short: 'پاکت' },
};

export interface ViewMeta {
  title: string;
  subtitle: string;
}

export const VIEW_META: Record<string, ViewMeta> = {
  overview_grid: {
    title: 'ویترین اصلی',
    subtitle: 'نمای کارتی برندها همراه با شاخص‌های کل فروشگاه',
  },
  overview_table: {
    title: 'جدول کل موجودی انبار',
    subtitle: 'مشاهده، جستجو و مدیریت تمام برندهای سیگار',
  },
  pos: {
    title: 'صندوق و فروش سریع (POS)',
    subtitle: 'اسکن بارکد باکس/پاکت، سبد چندقلمی و صدور فاکتور حرارتی',
  },
  customers: {
    title: 'حساب دفتری و نسیه مشتریان',
    subtitle: 'لیست مشتریان ثابت، مانده بدهی و تسویه حساب',
  },
  invoices: {
    title: 'فاکتورهای صادرشده',
    subtitle: 'تاریخچه فاکتورهای فروش با امکان چاپ مجدد',
  },
  analytics: {
    title: 'تحلیل مالی و رتبه‌بندی',
    subtitle: 'حاشیه سود، ارزش موجودی، رتبه‌بندی و هشدار کسری',
  },
  warehouses: {
    title: 'مدیریت چند انبار و حواله انتقال',
    subtitle: 'موجودی تفکیک‌شده انبارها، ویترین فروشگاه و حواله بین‌انباری',
  },
  telegram: {
    title: 'ربات تلگرام مدیر',
    subtitle: 'گزارش‌گیری خودکار شبانه ساعت ۲۳ و هشدارهای آنی انبارداری',
  },
  bulk_edit: {
    title: 'ویرایش سریع قیمت‌ها',
    subtitle: 'ویرایش گروهی قیمت خرید و فروش در یک جدول',
  },
  all_transactions: {
    title: 'دفتر کل تراکنش‌ها',
    subtitle: 'تمام خرید و فروش‌های ثبت‌شده با فیلتر برند و نوع عملیات',
  },
  roadmap: {
    title: 'نقشه راه ۴ فاز',
    subtitle: 'مشخصات فازها و دانلود مستقیم فایل JSON هر فاز',
  },
  backup: {
    title: 'پشتیبان‌گیری و بازیابی',
    subtitle: 'خروجی و ورودی فایل JSON برای انتقال یا بازیابی اطلاعات',
  },
  brand: {
    title: 'داشبورد اختصاصی سیگار',
    subtitle: 'آمار انبار، تاریخچه تراکنش‌ها و فروش روزانه',
  },
};

export interface BrandPreset
  extends Omit<import('../types').BrandInput, 'color' | 'barcodeBox' | 'barcodePack'> {
  color: ThemeKey;
  barcodeBox?: string;
  barcodePack?: string;
}

export const BRAND_PRESETS: BrandPreset[] = [
  {
    name: 'مارلبرو گلد',
    color: 'amber',
    packetsPerBox: 10,
    boxBuyPrice: 780000,
    boxSellPrice: 850000,
    packetBuyPrice: 78000,
    packetSellPrice: 90000,
  },
  {
    name: 'وینستون قرمز',
    color: 'rose',
    packetsPerBox: 10,
    boxBuyPrice: 620000,
    boxSellPrice: 680000,
    packetBuyPrice: 62000,
    packetSellPrice: 72000,
  },
  {
    name: 'وینستون آبی',
    color: 'blue',
    packetsPerBox: 10,
    boxBuyPrice: 610000,
    boxSellPrice: 660000,
    packetBuyPrice: 61000,
    packetSellPrice: 70000,
  },
  {
    name: 'بهمن کوچک',
    color: 'emerald',
    packetsPerBox: 20,
    boxBuyPrice: 450000,
    boxSellPrice: 500000,
    packetBuyPrice: 22500,
    packetSellPrice: 27000,
  },
  {
    name: 'مونتانا',
    color: 'purple',
    packetsPerBox: 10,
    boxBuyPrice: 540000,
    boxSellPrice: 600000,
    packetBuyPrice: 54000,
    packetSellPrice: 65000,
  },
  {
    name: 'کنت',
    color: 'slate',
    packetsPerBox: 10,
    boxBuyPrice: 700000,
    boxSellPrice: 760000,
    packetBuyPrice: 70000,
    packetSellPrice: 82000,
  },
];
