import React, { useEffect, useState } from 'react';
import {
  Send,
  Bot,
  Key,
  MessageSquare,
  ShieldAlert,
  Bell,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Copy,
  Clock,
} from 'lucide-react';
import { telegramApi } from '../../api';
import { useAuth } from '../../lib/auth';
import { useUi } from '../../store/useUi';
import { Button } from '../ui/Button';
import type { BotSetting } from '../../types';

export function TelegramBotView() {
  const { isAuthenticated } = useAuth();
  const notify = useUi((s) => s.notify);

  const [settings, setSettings] = useState<BotSetting | null>(null);
  const [botToken, setBotToken] = useState('');
  const [adminChatId, setAdminChatId] = useState('');
  const [enableDailyReport, setEnableDailyReport] = useState(true);
  const [enableLowStockAlert, setEnableLowStockAlert] = useState(true);
  const [enableCreditAlert, setEnableCreditAlert] = useState(true);
  const [dailyReportHour, setDailyReportHour] = useState(23);

  const [preview, setPreview] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);

  const loadData = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const [sData, pData] = await Promise.all([
        telegramApi.getSettings(),
        telegramApi.previewDailyReport(),
      ]);
      setSettings(sData);
      setAdminChatId(sData.adminChatId || '');
      setEnableDailyReport(sData.enableDailyReport);
      setEnableLowStockAlert(sData.enableLowStockAlert);
      setEnableCreditAlert(sData.enableCreditAlert);
      setDailyReportHour(sData.dailyReportHour || 23);
      setPreview(pData);
    } catch (err: any) {
      notify(err.message || 'خطا در دریافت اطلاعات ربات تلگرام', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isAuthenticated]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await telegramApi.updateSettings({
        ...(botToken ? { botToken } : {}),
        adminChatId,
        enableDailyReport,
        enableLowStockAlert,
        enableCreditAlert,
        dailyReportHour: Number(dailyReportHour),
      });
      notify('تنظیمات ربات تلگرام با موفقیت ذخیره شد', 'success');
      setBotToken('');
      await loadData();
    } catch (err: any) {
      notify(err.message || 'خطا در ذخیره تنظیمات', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestReport = async () => {
    setSending(true);
    try {
      const res = await telegramApi.sendReport();
      if (res.ok) {
        notify(res.message, 'success');
      } else {
        notify(res.message, 'error');
      }
    } catch (err: any) {
      notify(err.message || 'خطا در ارسال گزارش به تلگرام', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleCopyPreview = () => {
    if (!preview?.messageText) return;
    navigator.clipboard.writeText(preview.messageText);
    notify('متن گزارش در کلیپ‌بورد کپی شد', 'info');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-black text-slate-900 sm:text-2xl dark:text-slate-100">
            ربات تلگرام مدیر و گزارش‌گیری خودکار
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">
            ارسال خودکار خلاصه حسابداری شبانه ساعت ۲۳ و هشدارهای آنی افت موجودی به تلگرام صاحب فروشگاه
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>بروزرسانی پیش‌نمایش</span>
          </Button>
          <Button
            size="sm"
            onClick={handleSendTestReport}
            disabled={sending || !settings?.hasToken}
            className="gap-1.5"
          >
            <Send size={15} />
            <span>{sending ? 'در حال ارسال...' : 'ارسال آزمایشی به تلگرام'}</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Settings Form */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <Bot size={18} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  تنظیمات اتصال به تلگرام
                </h2>
                <span className="text-[11px] text-slate-400">اتصال مستقیم به Telegram Bot API</span>
              </div>
            </div>

            <form onSubmit={handleSaveSettings} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  توکن ربات تلگرام (Bot Token)
                </label>
                <div className="relative mt-1">
                  <input
                    type="password"
                    placeholder={settings?.botTokenMasked || 'مثلاً: 123456789:ABCdefGhIJKlmNo...'}
                    value={botToken}
                    onChange={(e) => setBotToken(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-mono text-slate-900 transition focus:border-rose-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100"
                  />
                  {settings?.hasToken && (
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 size={12} />
                      ذخیره شده
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  توکن دریافتی از ربات رسمی BotFather@ در تلگرام
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  شناسه عددی چت مدیر (Admin Chat ID)
                </label>
                <input
                  type="text"
                  placeholder="مثلاً: 123456789"
                  value={adminChatId}
                  onChange={(e) => setAdminChatId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-mono text-slate-900 transition focus:border-rose-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100"
                  required
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  شناسه عددی اکانت خود را می‌توانید با ارسال پیام به userinfobot@ به دست آورید.
                </p>
              </div>

              {/* Toggles */}
              <div className="space-y-3 pt-2">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableDailyReport}
                    onChange={(e) => setEnableDailyReport(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      ارسال خودکار گزارش شبانه
                    </span>
                    <p className="text-[11px] text-slate-400">
                      ارسال خلاصه‌حسابداری هر شب راس ساعت {dailyReportHour}:۰۰
                    </p>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableLowStockAlert}
                    onChange={(e) => setEnableLowStockAlert(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      هشدار آنی افت موجودی انبار
                    </span>
                    <p className="text-[11px] text-slate-400">
                      ارسال پیام لحظه‌ای به تلگرام هنگام رسیدن موجودی به زیر آستانه هشدار
                    </p>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableCreditAlert}
                    onChange={(e) => setEnableCreditAlert(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      هشدار ثبت فاکتورهای نسیه و اقساطی
                    </span>
                    <p className="text-[11px] text-slate-400">
                      اطلاع‌رسانی فوری در صورت ثبت فروش نسیه توسط صندوق‌دار
                    </p>
                  </div>
                </label>
              </div>

              <div className="pt-2">
                <Button type="submit" disabled={saving} className="w-full">
                  {saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات ربات'}
                </Button>
              </div>
            </form>
          </div>

          {/* Quick Guide Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
              <HelpCircle size={15} />
              <span>راهنمای ۳ مرحله‌ای ساخت ربات تلگرام:</span>
            </div>
            <ol className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400 list-decimal pr-4">
              <li>
                در تلگرام به آیدی <strong>BotFather@</strong> پیام دهید و دستور{' '}
                <code className="rounded bg-slate-200 px-1 py-0.5 font-mono text-[11px] dark:bg-slate-800">
                  /newbot
                </code>{' '}
                را ارسال کنید.
              </li>
              <li>نام و آیدی دلخواه برای ربات خود تعیین کرده و توکن دریافتی را کپی کنید.</li>
              <li>
                یکبار دکمه <strong>Start</strong> را در ربات تازه ساخته شده بزنید تا ربات مجاز به ارسال
                پیام به شما باشد.
              </li>
            </ol>
          </div>
        </div>

        {/* Live Preview Card */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <MessageSquare size={18} className="text-blue-500" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  پیش‌نمایش زنده پیام ارسالی به تلگرام (بر اساس دیتابیس امروز)
                </h2>
              </div>
              <Button variant="ghost" size="sm" onClick={handleCopyPreview} className="gap-1">
                <Copy size={13} />
                <span>کپی متن</span>
              </Button>
            </div>

            {/* Telegram Message Mockup */}
            <div className="mt-4 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 p-4 dark:from-slate-950 dark:to-slate-900">
              <div className="max-w-md rounded-2xl rounded-tr-none bg-white p-4 shadow-md dark:bg-slate-800">
                <div className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800 dark:text-slate-100 select-text">
                  {preview?.messageText || 'در حال آماده‌سازی گزارش امروز...'}
                </div>
                <div className="mt-3 flex items-center justify-end gap-1 text-[10px] text-slate-400">
                  <span>۲۳:۰۰</span>
                  <CheckCircle2 size={12} className="text-blue-500" />
                </div>
              </div>
            </div>

            {/* Summary Highlights */}
            {preview && (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="text-[11px] text-slate-400">فروش کل امروز</div>
                  <div className="mt-1 text-xs font-bold text-slate-800 dark:text-slate-200">
                    {preview.metrics?.todayBoxesSold} باکس / {preview.metrics?.todayPacketsSold} پاکت
                  </div>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="text-[11px] text-slate-400">سود خالص امروز</div>
                  <div className="mt-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {preview.metrics?.todayNetProfit?.toLocaleString()} ت
                  </div>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="text-[11px] text-slate-400">ارزش کل انبارها</div>
                  <div className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                    {preview.metrics?.totalInventoryValue?.toLocaleString()} ت
                  </div>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="text-[11px] text-slate-400">بدهی نسیه باز</div>
                  <div className="mt-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                    {preview.metrics?.totalCustomerDebt?.toLocaleString()} ت
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
