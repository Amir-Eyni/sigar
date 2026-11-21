import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Download,
  FileJson,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useStore, STORAGE_INFO_KEY } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { BACKUP_SCHEMA_VERSION, buildBackup, parseBackup } from '../../lib/backup';
import { downloadJson, faNum } from '../../lib/format';
import { todayJalali } from '../../lib/persianDate';
import { Button } from '../ui/Button';
import type { Brand, Customer, Invoice } from '../../types';

interface Preview {
  brands: Brand[];
  customers: Customer[];
  invoices: Invoice[];
  invoiceSeq: number;
  warnings: string[];
  fileName: string;
}

export function BackupRestore() {
  const brands = useStore((s) => s.brands);
  const customers = useStore((s) => s.customers);
  const invoices = useStore((s) => s.invoices);
  const invoiceSeq = useStore((s) => s.invoiceSeq);
  const replaceAll = useStore((s) => s.replaceAll);
  const notify = useUi((s) => s.notify);
  const confirmReset = useUi((s) => s.confirmReset);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const txCount = useMemo(
    () => brands.reduce((sum, brand) => sum + brand.transactions.length, 0),
    [brands],
  );

  const storageBytes = useMemo(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_INFO_KEY) ?? '';
      return new Blob([raw]).size;
    } catch {
      return 0;
    }
  }, [brands]);

  const exportData = () => {
    const payload = buildBackup(brands, customers, invoices, invoiceSeq);
    const stamp = todayJalali().replace(/\//g, '-');
    downloadJson(`sigar-backup-${stamp}.json`, payload);
    notify('فایل پشتیبان با موفقیت دانلود شد.');
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setPreview(null);
    setBusy(true);
    try {
      const text = await file.text();
      const result = parseBackup(text);
      setPreview({ ...result, fileName: file.name });
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'خواندن فایل ناموفق بود.');
    } finally {
      setBusy(false);
    }
  };

  const applyImport = () => {
    if (!preview) return;
    replaceAll(preview.brands, preview.customers, preview.invoices, preview.invoiceSeq);
    notify(
      `اطلاعات ${faNum(preview.brands.length)} برند، ${faNum(preview.customers.length)} مشتری و ${faNum(preview.invoices.length)} فاکتور جایگزین شد.`,
    );
    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Export */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Archive size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                خروجی گرفتن (Export JSON)
              </h3>
              <p className="mt-1 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                تمام برندها و تراکنش‌ها در یک فایل JSON ذخیره می‌شوند. این فایل برای انتقال به
                دستگاه دیگر یا بازیابی بعدی استفاده می‌شود.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[10px]">
                <span className="rounded-full bg-slate-100 px-2 py-1 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {faNum(brands.length)} برند
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-1 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {faNum(txCount)} تراکنش
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-1 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {faNum(customers.length)} مشتری
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-1 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {faNum(invoices.length)} فاکتور
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-1 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  نسخه {BACKUP_SCHEMA_VERSION}
                </span>
              </div>
              <Button className="mt-4" size="sm" onClick={exportData}>
                <Download size={14} />
                دانلود فایل پشتیبان
              </Button>
            </div>
          </div>
        </section>

        {/* Import */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Upload size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                بازیابی اطلاعات (Import JSON)
              </h3>
              <p className="mt-1 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                فایل پشتیبان را انتخاب کنید. ساختار فایل اعتبارسنجی می‌شود و سپس می‌توانید
                داده‌های فعلی را جایگزین کنید.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="mt-3 block w-full cursor-pointer rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-[11px] text-slate-500 file:mr-2 file:cursor-pointer file:rounded-lg file:border-0 file:bg-slate-200 file:px-3 file:py-1.5 file:text-[11px] file:font-bold file:text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400 dark:file:bg-slate-800 dark:file:text-slate-200"
                onChange={(event) => void handleFile(event.target.files?.[0])}
              />

              {busy ? (
                <p className="mt-2 text-[11px] text-slate-500">در حال خواندن فایل…</p>
              ) : null}

              {error ? (
                <div className="mt-2 flex items-start gap-1.5 rounded-xl bg-rose-500/10 px-3 py-2 text-[11px] text-rose-600 dark:text-rose-400">
                  <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              ) : null}

              {preview ? (
                <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck size={14} />
                    فایل معتبر است: {faNum(preview.brands.length)} برند
                    {preview.customers.length > 0 ? ` • ${faNum(preview.customers.length)} مشتری` : ''}
                    {preview.invoices.length > 0 ? ` • ${faNum(preview.invoices.length)} فاکتور` : ''}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                    {preview.fileName} • {faNum(
                      preview.brands.reduce((sum, brand) => sum + brand.transactions.length, 0),
                    )}{' '}
                    تراکنش
                  </p>
                  {preview.warnings.length > 0 ? (
                    <ul className="mt-2 list-inside list-disc space-y-0.5 text-[10px] text-amber-600 dark:text-amber-400">
                      {preview.warnings.slice(0, 4).map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                      {preview.warnings.length > 4 ? (
                        <li>و {faNum(preview.warnings.length - 4)} هشدار دیگر…</li>
                      ) : null}
                    </ul>
                  ) : null}
                  <div className="mt-3 flex gap-1.5">
                    <Button size="sm" variant="success" onClick={applyImport}>
                      جایگزینی داده‌ها
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setPreview(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                    >
                      انصراف
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Reset */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-500/10 text-rose-500">
              <RotateCcw size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                بازنشانی به داده‌های نمونه
              </h3>
              <p className="mt-1 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                تمام برندها و تراکنش‌های فعلی حذف و داده‌های نمونه اولیه بازگردانی می‌شوند. پیش از
                این کار خروجی پشتیبان بگیرید.
              </p>
              <Button className="mt-4" size="sm" variant="danger" onClick={confirmReset}>
                <RotateCcw size={14} />
                بازنشانی داده‌ها
              </Button>
            </div>
          </div>
        </section>

        {/* Storage */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-500/10 text-slate-500 dark:text-slate-300">
              <FileJson size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                وضعیت ذخیره‌سازی محلی
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-950/40">
                  <dt className="text-[10px] text-slate-500 dark:text-slate-400">کلید ذخیره‌سازی</dt>
                  <dd className="mt-0.5 truncate font-mono text-[10px] text-slate-700 dark:text-slate-300">
                    {STORAGE_INFO_KEY}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-950/40">
                  <dt className="text-[10px] text-slate-500 dark:text-slate-400">حجم داده</dt>
                  <dd className="mt-0.5 font-bold text-slate-700 dark:text-slate-300">
                    {faNum(Math.round(storageBytes / 1024))} کیلوبایت
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-950/40">
                  <dt className="text-[10px] text-slate-500 dark:text-slate-400">برندها</dt>
                  <dd className="mt-0.5 font-bold text-slate-700 dark:text-slate-300">
                    {faNum(brands.length)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-950/40">
                  <dt className="text-[10px] text-slate-500 dark:text-slate-400">تراکنش‌ها</dt>
                  <dd className="mt-0.5 font-bold text-slate-700 dark:text-slate-300">
                    {faNum(txCount)}
                  </dd>
                </div>
              </dl>
              <p className="mt-2 text-[10px] leading-5 text-slate-400">
                داده‌ها به‌صورت خودکار در LocalStorage همین مرورگر ذخیره می‌شوند.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
