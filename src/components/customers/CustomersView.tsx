import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  FileSpreadsheet,
  HandCoins,
  Pencil,
  PlusCircle,
  Search,
  Store,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import type { Customer } from '../../types';
import { useStore } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { getCustomerDebt } from '../../lib/calculations';
import { exportCustomersToExcel } from '../../lib/excel';
import { faNum, toman } from '../../lib/format';
import { formatJalali, todayJalali } from '../../lib/persianDate';
import { newId } from '../../lib/sampleData';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';
import { NumberInput } from '../ui/NumberInput';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const INPUT_CLASS =
  'h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

interface FormState {
  fullName: string;
  phone: string;
  shopName: string;
  dueDate: string;
}

const EMPTY_FORM: FormState = { fullName: '', phone: '', shopName: '', dueDate: '' };

export function CustomersView() {
  const customers = useStore((s) => s.customers);
  const invoices = useStore((s) => s.invoices);
  const addCustomer = useStore((s) => s.addCustomer);
  const updateCustomer = useStore((s) => s.updateCustomer);
  const deleteCustomer = useStore((s) => s.deleteCustomer);
  const addCustomerPayment = useStore((s) => s.addCustomerPayment);
  const deleteCustomerPayment = useStore((s) => s.deleteCustomerPayment);
  const notify = useUi((s) => s.notify);

  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);

  /* repayment form */
  const [payAmount, setPayAmount] = useState(0);
  const [payNote, setPayNote] = useState('');

  const rows = useMemo(() => {
    const term = query.trim();
    return customers
      .map((customer) => ({ customer, debt: getCustomerDebt(customer, invoices) }))
      .filter(({ customer }) =>
        term
          ? customer.fullName.includes(term) ||
            customer.shopName.includes(term) ||
            customer.phone.includes(term)
          : true,
      )
      .sort((a, b) => b.debt.totalDebt - a.debt.totalDebt);
  }, [customers, invoices, query]);

  const totals = useMemo(() => {
    let debt = 0;
    let creditors = 0;
    for (const customer of customers) {
      const d = getCustomerDebt(customer, invoices).totalDebt;
      debt += d;
      if (d > 0) creditors += 1;
    }
    return { debt, creditors };
  }, [customers, invoices]);

  const detail = customers.find((c) => c.id === detailId) ?? null;
  const detailDebt = detail ? getCustomerDebt(detail, invoices) : null;
  const detailInvoices = detail
    ? invoices.filter((i) => i.customerId === detail.id)
    : [];

  /* ---------------- actions ---------------- */

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (customer: Customer) => {
    setEditing(customer);
    setForm({
      fullName: customer.fullName,
      phone: customer.phone,
      shopName: customer.shopName,
      dueDate: customer.dueDate,
    });
    setFormOpen(true);
  };

  const saveForm = () => {
    if (!form.fullName.trim() && !form.shopName.trim()) {
      notify('نام مشتری یا نام فروشگاه را وارد کنید.', 'error');
      return;
    }
    const payload = {
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      shopName: form.shopName.trim(),
      dueDate: form.dueDate.trim(),
    };
    if (editing) {
      updateCustomer(editing.id, payload);
      notify('اطلاعات مشتری به‌روزرسانی شد.');
    } else {
      addCustomer(payload);
      notify('مشتری جدید ثبت شد.');
    }
    setFormOpen(false);
  };

  const recordPayment = () => {
    if (!detail || payAmount <= 0) return;
    addCustomerPayment(detail.id, {
      amount: payAmount,
      date: todayJalali(),
      time: new Date().toTimeString().slice(0, 5),
      note: payNote.trim(),
    });
    setPayAmount(0);
    setPayNote('');
    notify('پرداخت مشتری ثبت و بدهی کاهش یافت.');
  };

  const removeCustomer = (customer: Customer) => {
    setCustomerToDelete(customer);
  };

  /* ---------------- render ---------------- */

  return (
    <div className="space-y-4">
      {/* Summary */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryCard
          icon={Users}
          label="تعداد مشتریان"
          value={faNum(customers.length)}
          tone="slate"
        />
        <SummaryCard
          icon={Wallet}
          label="کل مانده بدهی"
          value={toman(totals.debt)}
          tone="rose"
        />
        <SummaryCard
          icon={AlertTriangle}
          label="بدهکار"
          value={`${faNum(totals.creditors)} نفر`}
          tone="amber"
        />
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* List */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="flex-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              فهرست مشتریان ثابت
            </h2>
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute inset-y-0 right-2.5 my-auto text-slate-400"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="جستجو…"
                className="h-9 w-40 rounded-xl border border-slate-200 bg-slate-50 pr-8 text-xs outline-none focus:border-amber-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            {customers.length > 0 ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  exportCustomersToExcel(customers, invoices);
                  notify('فایل اکسل مشتریان دانلود شد.');
                }}
              >
                <FileSpreadsheet size={14} />
                خروجی اکسل
              </Button>
            ) : null}
            <Button size="sm" onClick={openCreate}>
              <PlusCircle size={14} />
              مشتری جدید
            </Button>
          </div>

          {rows.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={Users}
                title="مشتری‌ای ثبت نشده"
                description="مشتریان ثابت (سوپرمارکت‌ها و خریداران عمده) را اضافه کنید تا فروش نسیه و حساب دفتری برایشان ثبت شود."
                action={
                  <Button size="sm" onClick={openCreate}>
                    <PlusCircle size={14} />
                    افزودن مشتری
                  </Button>
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map(({ customer, debt }) => (
                <li
                  key={customer.id}
                  className={`flex flex-wrap items-center gap-3 px-4 py-3 transition ${
                    detailId === customer.id ? 'bg-amber-500/5' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setDetailId(detailId === customer.id ? null : customer.id)}
                    className="min-w-0 flex-1 text-right"
                  >
                    <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                      {customer.shopName || customer.fullName}
                      {customer.shopName && customer.fullName ? (
                        <span className="font-normal text-slate-500"> — {customer.fullName}</span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-500">
                      {customer.phone ? <span dir="ltr">{customer.phone}</span> : null}
                      {debt.lastTransactionDate ? (
                        <span className="flex items-center gap-1">
                          <CalendarClock size={11} />
                          {formatJalali(debt.lastTransactionDate)}
                        </span>
                      ) : null}
                    </p>
                  </button>

                  <Badge tone={debt.totalDebt > 0 ? 'danger' : 'success'}>
                    {debt.totalDebt > 0 ? toman(debt.totalDebt) : 'تسویه'}
                  </Badge>

                  <div className="flex gap-1">
                    <button
                      type="button"
                      aria-label="ویرایش"
                      onClick={() => openEdit(customer)}
                      className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label="حذف"
                      onClick={() => removeCustomer(customer)}
                      className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Detail / repayment */}
        <section className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {!detail || !detailDebt ? (
            <>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                جزئیات حساب دفتری
              </h2>
              <p className="mt-2 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                برای مشاهده مانده بدهی، فاکتورهای نسیه و ثبت پرداخت، روی یکی از مشتریان کلیک
                کنید.
              </p>
            </>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                    {detail.shopName || detail.fullName}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {detail.fullName}
                    {detail.phone ? ` • ${detail.phone}` : ''}
                  </p>
                </div>
                <Store size={15} className="shrink-0 text-slate-400" />
              </div>

              <dl className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-3 text-[11px] dark:bg-slate-950/40">
                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                  <dt>باز فاکتور (نسیه)</dt>
                  <dd>{toman(detailDebt.invoicedDebt)}</dd>
                </div>
                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                  <dt>پرداخت‌شده</dt>
                  <dd>{toman(detailDebt.paidTotal)}</dd>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  <dt>مانده بدهی</dt>
                  <dd className={detailDebt.totalDebt > 0 ? 'text-rose-500' : 'text-emerald-600'}>
                    {toman(detailDebt.totalDebt)}
                  </dd>
                </div>
                {detail.dueDate ? (
                  <div className="flex justify-between text-slate-500 dark:text-slate-400">
                    <dt>سررسید تسویه</dt>
                    <dd>{formatJalali(detail.dueDate)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                  <dt>تعداد فاکتور باز</dt>
                  <dd>{faNum(detailDebt.openInvoiceCount)}</dd>
                </div>
              </dl>

              {/* Repayment */}
              <div className="mt-3 border-t border-dashed border-slate-200 pt-3 dark:border-slate-700">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                  <HandCoins size={14} />
                  ثبت پرداخت (تسویه)
                </p>
                <NumberInput
                  label="مبلغ پرداختی"
                  value={payAmount}
                  onChange={setPayAmount}
                  step={100000}
                  quickAdds={[100000, 500000, 1000000]}
                />
                <input
                  value={payNote}
                  onChange={(event) => setPayNote(event.target.value)}
                  placeholder="توضیح (اختیاری)"
                  className={`${INPUT_CLASS} mt-2 h-9 text-xs`}
                />
                <Button
                  size="sm"
                  variant="success"
                  className="mt-2 w-full"
                  disabled={payAmount <= 0}
                  onClick={recordPayment}
                >
                  <HandCoins size={14} />
                  ثبت پرداخت
                </Button>
              </div>

              {/* Payment history */}
              {detail.payments.length > 0 ? (
                <ul className="mt-3 space-y-1.5">
                  {detail.payments
                    .slice()
                    .reverse()
                    .map((payment) => (
                      <li
                        key={payment.id}
                        className="flex items-center gap-2 rounded-lg bg-emerald-500/5 px-2.5 py-1.5 text-[11px]"
                      >
                        <span className="flex-1 text-slate-600 dark:text-slate-300">
                          {formatJalali(payment.date)}
                          {payment.note ? ` • ${payment.note}` : ''}
                        </span>
                        <b className="text-emerald-600 dark:text-emerald-400">
                          {toman(payment.amount)}
                        </b>
                        <button
                          type="button"
                          aria-label="حذف پرداخت"
                          onClick={() => {
                            deleteCustomerPayment(detail.id, payment.id);
                            notify('پرداخت حذف شد.', 'info');
                          }}
                          className="text-slate-400 transition hover:text-rose-500"
                        >
                          <Trash2 size={12} />
                        </button>
                      </li>
                    ))}
                </ul>
              ) : null}

              {/* Open invoices */}
              {detailInvoices.length > 0 ? (
                <div className="mt-3 border-t border-dashed border-slate-200 pt-3 dark:border-slate-700">
                  <p className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                    فاکتورهای این مشتری
                  </p>
                  <ul className="space-y-1">
                    {detailInvoices
                      .slice()
                      .reverse()
                      .slice(0, 8)
                      .map((invoice) => (
                        <li
                          key={invoice.id}
                          className="flex items-center justify-between gap-2 text-[11px]"
                        >
                          <span className="text-slate-500">
                            #{faNum(invoice.invoiceNumber)} • {formatJalali(invoice.date)}
                          </span>
                          <span className="font-bold text-slate-700 dark:text-slate-200">
                            {toman(invoice.totalPayable)}
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>
              ) : null}
            </>
          )}
        </section>
      </div>

      {/* Create / edit modal */}
      {formOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setFormOpen(false);
          }}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            role="dialog"
            aria-modal="true"
            aria-label={editing ? 'ویرایش مشتری' : 'مشتری جدید'}
          >
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {editing ? 'ویرایش مشتری' : 'مشتری جدید'}
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
                برای فروش نسیه (حساب دفتری) مشتری را ثبت کنید.
              </p>
            </div>

            <div className="space-y-3 px-5 py-4">
              <Field
                label="نام فروشگاه / سوپرمارکت"
                value={form.shopName}
                onChange={(value) => setForm((f) => ({ ...f, shopName: value }))}
                placeholder="سوپرمارکت ولیعصر"
              />
              <Field
                label="نام شخص"
                value={form.fullName}
                onChange={(value) => setForm((f) => ({ ...f, fullName: value }))}
                placeholder="علی رضایی"
              />
              <Field
                label="شماره تماس"
                value={form.phone}
                onChange={(value) => setForm((f) => ({ ...f, phone: value }))}
                placeholder="0912…"
                dir="ltr"
              />
              <Field
                label="تاریخ سررسید تسویه (اختیاری)"
                value={form.dueDate}
                onChange={(value) => setForm((f) => ({ ...f, dueDate: value }))}
                placeholder="1405/09/01"
                dir="ltr"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/40">
              <Button variant="outline" size="sm" onClick={() => setFormOpen(false)}>
                انصراف
              </Button>
              <Button size="sm" onClick={saveForm}>
                ذخیره
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(customerToDelete)}
        title="حذف حساب مشتری"
        description={
          customerToDelete
            ? (() => {
                const count = invoices.filter((i) => i.customerId === customerToDelete.id).length;
                const debt = getCustomerDebt(customerToDelete, invoices).totalDebt;
                return count > 0
                  ? `«${customerToDelete.shopName || customerToDelete.fullName}» دارای ${faNum(count)} فاکتور ثبت‌شده${
                      debt > 0 ? ` و ${toman(debt)} مانده بدهی` : ''
                    } است. با حذف مشتری، فاکتورهای او به وضعیت «مشتری گذری» منتقل می‌شوند. آیا از حذف اطمینان دارید؟`
                  : `آیا از حذف «${customerToDelete.shopName || customerToDelete.fullName}» اطمینان دارید؟`;
              })()
            : ''
        }
        confirmLabel="حذف مشتری"
        onConfirm={() => {
          if (customerToDelete) {
            deleteCustomer(customerToDelete.id);
            if (detailId === customerToDelete.id) setDetailId(null);
            notify('مشتری حذف شد.', 'info');
            setCustomerToDelete(null);
          }
        }}
        onClose={() => setCustomerToDelete(null)}
      />
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  dir,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  dir?: 'ltr' | 'rtl';
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
        {label}
      </label>
      <input
        dir={dir}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={INPUT_CLASS}
      />
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Users;
  label: string;
  value: string;
  tone: 'slate' | 'rose' | 'amber';
}) {
  const tones = {
    slate: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
    rose: 'bg-rose-500/10 text-rose-500',
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  } as const;
  return (
    <section className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-0.5 truncate text-sm font-extrabold text-slate-900 dark:text-slate-100">
          {value}
        </p>
      </div>
    </section>
  );
}
