import { useMemo, useState } from 'react';
import { FileSpreadsheet, Printer, ReceiptText, Search, Trash2 } from 'lucide-react';
import type { Invoice, PaymentStatus } from '../../types';
import { useStore } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { PAYMENT_STATUSES, PAYMENT_STATUS_KEYS } from '../../lib/constants';
import { faNum, toman } from '../../lib/format';
import { formatJalali } from '../../lib/persianDate';
import { exportInvoicesToExcel } from '../../lib/excel';
import { EmptyState } from '../ui/EmptyState';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { ReceiptView } from '../pos/ReceiptView';

const SELECT_CLASS =
  'h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950';

/** MOD_202 — full invoice history with re-print / re-share. */
export function InvoicesView() {
  const invoices = useStore((s) => s.invoices);
  const deleteInvoice = useStore((s) => s.deleteInvoice);
  const notify = useUi((s) => s.notify);

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | PaymentStatus>('all');
  const [openInvoice, setOpenInvoice] = useState<Invoice | null>(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);

  const rows = useMemo(() => {
    const term = query.trim();
    return invoices
      .filter((invoice) => status === 'all' || invoice.paymentStatus === status)
      .filter((invoice) =>
        term
          ? String(invoice.invoiceNumber).includes(term) ||
            invoice.customerName.includes(term) ||
            invoice.items.some((item) => item.brandName.includes(term))
          : true,
      )
      .sort((a, b) => b.invoiceNumber - a.invoiceNumber);
  }, [invoices, query, status]);

  const totals = useMemo(() => {
    let payable = 0;
    let profit = 0;
    for (const invoice of invoices) {
      payable += invoice.totalPayable;
      profit += invoice.netInvoiceProfit;
    }
    return { payable, profit };
  }, [invoices]);

  const removeInvoice = (invoice: Invoice) => {
    setInvoiceToDelete(invoice);
  };

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="تعداد فاکتور" value={faNum(invoices.length)} />
        <Stat label="مجموع فروش" value={toman(totals.payable)} />
        <Stat
          label="مجموع سود"
          value={toman(totals.profit)}
          tone={totals.profit >= 0 ? 'positive' : 'negative'}
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <h2 className="flex-1 text-sm font-bold text-slate-900 dark:text-slate-100">
            فهرست فاکتورها
          </h2>
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute inset-y-0 right-2.5 my-auto text-slate-400"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="شماره، مشتری، برند…"
              className="h-9 w-44 rounded-xl border border-slate-200 bg-slate-50 pr-8 text-xs outline-none focus:border-amber-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as 'all' | PaymentStatus)}
            className={SELECT_CLASS}
          >
            <option value="all">همه وضعیت‌ها</option>
            {PAYMENT_STATUS_KEYS.map((key) => (
              <option key={key} value={key}>
                {PAYMENT_STATUSES[key].label}
              </option>
            ))}
          </select>
          {invoices.length > 0 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                exportInvoicesToExcel(invoices);
                notify('فایل اکسل فاکتورها دانلود شد.');
              }}
            >
              <FileSpreadsheet size={14} />
              خروجی اکسل
            </Button>
          ) : null}
        </div>

        {rows.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={ReceiptText}
              title="فاکتوری ثبت نشده"
              description="فاکتورها پس از تسویه در صندوق (POS) به‌صورت خودکار اینجا ثبت می‌شوند."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400 dark:border-slate-800">
                  <th className="px-4 py-2.5 text-right font-bold">شماره</th>
                  <th className="px-4 py-2.5 text-right font-bold">تاریخ</th>
                  <th className="px-4 py-2.5 text-right font-bold">مشتری</th>
                  <th className="px-4 py-2.5 text-right font-bold">اقلام</th>
                  <th className="px-4 py-2.5 text-right font-bold">مبلغ</th>
                  <th className="px-4 py-2.5 text-right font-bold">وضعیت</th>
                  <th className="px-4 py-2.5 text-left font-bold">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800/60">
                {rows.map((invoice) => {
                  const meta = PAYMENT_STATUSES[invoice.paymentStatus];
                  return (
                    <tr key={invoice.id} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 font-bold text-slate-800 dark:text-slate-100">
                        #{faNum(invoice.invoiceNumber)}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">
                        {formatJalali(invoice.date)} <span className="text-[10px]">{invoice.time}</span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                        {invoice.customerName || <span className="text-slate-400">گذری</span>}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">
                        {faNum(invoice.items.length)} قلم
                      </td>
                      <td className="px-4 py-2.5 font-bold text-slate-800 dark:text-slate-100">
                        {toman(invoice.totalPayable)}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge
                          tone={
                            invoice.paymentStatus === 'CREDIT_DEBT'
                              ? 'danger'
                              : invoice.paymentStatus === 'PARTIAL'
                                ? 'warning'
                                : 'success'
                          }
                        >
                          {meta.short}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            aria-label="چاپ مجدد"
                            title="چاپ / اشتراک‌گذاری"
                            onClick={() => setOpenInvoice(invoice)}
                            className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-amber-500/10 hover:text-amber-600"
                          >
                            <Printer size={14} />
                          </button>
                          <button
                            type="button"
                            aria-label="حذف فاکتور"
                            title="حذف و بازگشت موجودی"
                            onClick={() => removeInvoice(invoice)}
                            className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-500"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-[11px] leading-5 text-slate-400">
        حذف فاکتور، تمام تراکنش‌های مرتبط با آن را نیز حذف می‌کند و موجودی انبار برندها
        به‌صورت خودکار به پیش از صدور فاکتور برمی‌گردد.
      </p>

      {openInvoice ? (
        <ReceiptView invoice={openInvoice} onClose={() => setOpenInvoice(null)} />
      ) : null}

      <ConfirmDialog
        open={Boolean(invoiceToDelete)}
        title="حذف فاکتور و برگشت موجودی"
        description={
          invoiceToDelete
            ? `آیا از حذف فاکتور شماره #${faNum(invoiceToDelete.invoiceNumber)} (${
                invoiceToDelete.customerName || 'مشتری گذری'
              } — ${toman(invoiceToDelete.totalPayable)}) اطمینان دارید؟ تمام تراکنش‌های آن بازگردانی شده و موجودی انبار سیگارها و مانده بدهی مشتری به حالت قبل برمی‌گردد.`
            : ''
        }
        confirmLabel="حذف فاکتور"
        onConfirm={() => {
          if (invoiceToDelete) {
            deleteInvoice(invoiceToDelete.id);
            notify('فاکتور حذف و موجودی انبار بازگردانده شد.', 'info');
            setInvoiceToDelete(null);
          }
        }}
        onClose={() => setInvoiceToDelete(null)}
      />
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: 'positive' | 'negative';
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{label}</p>
      <p
        className={`mt-1 text-sm font-extrabold ${
          tone === 'positive'
            ? 'text-emerald-600 dark:text-emerald-400'
            : tone === 'negative'
              ? 'text-rose-500'
              : 'text-slate-900 dark:text-slate-100'
        }`}
      >
        {value}
      </p>
    </section>
  );
}
