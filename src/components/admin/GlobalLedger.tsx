import { useMemo, useState } from 'react';
import { FileSpreadsheet, History, Search, Trash2 } from 'lucide-react';
import type { TxType } from '../../types';
import { useStore } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { TX_TYPES, TX_TYPE_KEYS } from '../../lib/constants';
import { BRAND_THEMES } from '../../lib/constants';
import { dateTimeKey, formatJalali } from '../../lib/persianDate';
import { enDigits, faNum, toman } from '../../lib/format';
import { exportTransactionsToExcel } from '../../lib/excel';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';

const SELECT_CLASS =
  'h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950';

export function GlobalLedger() {
  const brands = useStore((s) => s.brands);
  const confirmDeleteTx = useUi((s) => s.confirmDeleteTx);
  const notify = useUi((s) => s.notify);

  const [brandId, setBrandId] = useState('all');
  const [type, setType] = useState<'all' | TxType>('all');
  const [query, setQuery] = useState('');
  const hasAnyTransactions = brands.some((brand) => brand.transactions.length > 0);

  const { rows, totals } = useMemo(() => {
    const all = brands.flatMap((brand) =>
      brand.transactions.map((tx) => ({ brand, tx })),
    );

    const term = query.trim();
    const asciiTerm = enDigits(term);

    const filtered = all
      .filter((row) => brandId === 'all' || row.brand.id === brandId)
      .filter((row) => type === 'all' || row.tx.type === type)
      .filter((row) => {
        if (!term) return true;
        return (
          row.brand.name.includes(term) ||
          row.tx.date.includes(asciiTerm) ||
          row.tx.note.includes(term)
        );
      })
      .sort((a, b) =>
        dateTimeKey(b.tx.date, b.tx.time).localeCompare(dateTimeKey(a.tx.date, a.tx.time)),
      );

    let revenue = 0;
    let purchase = 0;
    let profit = 0;
    for (const { tx } of filtered) {
      if (tx.type === 'box_buy') {
        purchase += tx.qty * tx.unitPrice;
      } else {
        revenue += tx.qty * tx.unitPrice;
        profit += tx.qty * (tx.unitPrice - tx.unitCost);
      }
    }

    return { rows: filtered, totals: { revenue, purchase, profit, count: filtered.length } };
  }, [brands, brandId, type, query]);

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: 'تعداد رکورد', value: faNum(totals.count), tone: 'text-slate-800 dark:text-slate-100' },
          { label: 'مجموع فروش', value: toman(totals.revenue), tone: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'مجموع خرید', value: toman(totals.purchase), tone: 'text-blue-600 dark:text-blue-400' },
          { label: 'سود ثبت‌شده', value: toman(totals.profit), tone: totals.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500' },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="text-[10px] text-slate-500 dark:text-slate-400">{item.label}</p>
            <p className={`mt-1 truncate text-xs font-extrabold ${item.tone}`}>{item.value}</p>
          </div>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <History size={15} />
            </span>
            <div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                دفتر کل تراکنش‌های همه سیگارها
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                با فیلتر برند، نوع عملیات و جستجوی تاریخ یا توضیح
              </p>
            </div>
          </div>

          <div className="mr-auto flex flex-wrap items-center gap-1.5">
            <div className="relative">
              <Search
                size={13}
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="جستجو…"
                className="h-9 w-40 rounded-xl border border-slate-200 bg-slate-50 pr-8 pl-2 text-[11px] outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <select
              value={brandId}
              onChange={(event) => setBrandId(event.target.value)}
              className={SELECT_CLASS}
              aria-label="فیلتر برند"
            >
              <option value="all">همه برندها</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>

            <select
              value={type}
              onChange={(event) => setType(event.target.value as 'all' | TxType)}
              className={SELECT_CLASS}
              aria-label="فیلتر نوع عملیات"
            >
              <option value="all">همه عملیات</option>
              {TX_TYPE_KEYS.map((key) => (
                <option key={key} value={key}>
                  {TX_TYPES[key].short}
                </option>
              ))}
            </select>

            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                exportTransactionsToExcel(rows);
                notify('خروجی اکسل دفتر کل با موفقیت دانلود شد.');
              }}
              disabled={rows.length === 0}
              className="gap-1.5"
            >
              <FileSpreadsheet size={14} className="text-emerald-600 dark:text-emerald-400" />
              <span>خروجی اکسل</span>
            </Button>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={History}
              title={hasAnyTransactions ? 'تراکنشی مطابق فیلترها پیدا نشد' : 'تراکنشی ثبت نشده است'}
              description={
                hasAnyTransactions
                  ? 'فیلتر برند، نوع عملیات یا عبارت جستجو را تغییر دهید.'
                  : 'پس از ثبت خرید یا فروش، سوابق در این بخش نمایش داده می‌شوند.'
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-right text-[11px]">
              <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
                <tr>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">برند</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">تاریخ</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">ساعت</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">نوع</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">تعداد</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">قیمت واحد</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">مبلغ کل</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">سود</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">توضیح</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map(({ brand, tx }) => {
                  const meta = TX_TYPES[tx.type];
                  const theme = BRAND_THEMES[brand.color];
                  const isSale = tx.type !== 'box_buy';
                  return (
                    <tr
                      key={`${brand.id}-${tx.id}`}
                      className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <span className="flex items-center gap-1.5">
                          <span className={`h-2 w-2 rounded-full ${theme.dot}`} />
                          <span className="font-bold text-slate-800 dark:text-slate-100">
                            {brand.name}
                          </span>
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">{formatJalali(tx.date)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-slate-500 dark:text-slate-400">
                        {formatJalali(tx.time)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                          {meta.short}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-bold">
                        {faNum(tx.qty)}{' '}
                        <span className="text-[9px] font-normal text-slate-400">
                          {tx.type === 'pack_sale' ? 'پاکت' : 'باکس'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">{toman(tx.unitPrice)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-medium">
                        {toman(tx.qty * tx.unitPrice)}
                      </td>
                      <td
                        className={`whitespace-nowrap px-3 py-2.5 font-bold ${
                          !isSale
                            ? 'text-slate-400'
                            : tx.unitPrice - tx.unitCost >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-500'
                        }`}
                      >
                        {isSale ? toman(tx.qty * (tx.unitPrice - tx.unitCost)) : '—'}
                      </td>
                      <td
                        className="max-w-[200px] truncate px-3 py-2.5 text-slate-500 dark:text-slate-400"
                        title={tx.note}
                      >
                        {tx.note || '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => confirmDeleteTx(brand.id, tx.id)}
                          title="حذف و بازگشت موجودی"
                          aria-label="حذف تراکنش"
                          className="grid h-7 w-7 place-items-center rounded-lg text-rose-400 transition hover:bg-rose-500/10 hover:text-rose-500"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
