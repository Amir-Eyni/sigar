import { useMemo, useState } from 'react';
import { History, Search, Trash2 } from 'lucide-react';
import type { Brand, TxType } from '../../types';
import { useUi } from '../../store/useUi';
import { TX_TYPES, TX_TYPE_KEYS } from '../../lib/constants';
import { dateTimeKey, formatJalali } from '../../lib/persianDate';
import { enDigits, faNum, toman } from '../../lib/format';
import { EmptyState } from '../ui/EmptyState';

const SELECT_CLASS =
  'h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950';

export function BrandTxHistory({ brand }: { brand: Brand }) {
  const [type, setType] = useState<'all' | TxType>('all');
  const [query, setQuery] = useState('');
  const confirmDeleteTx = useUi((s) => s.confirmDeleteTx);

  const rows = useMemo(() => {
    const term = query.trim();
    const asciiTerm = enDigits(term);
    return brand.transactions
      .filter((tx) => type === 'all' || tx.type === type)
      .filter((tx) => {
        if (!term) return true;
        return (
          tx.date.includes(asciiTerm) ||
          tx.time.includes(asciiTerm) ||
          tx.note.includes(term)
        );
      })
      .sort((a, b) => dateTimeKey(b.date, b.time).localeCompare(dateTimeKey(a.date, a.time)));
  }, [brand.transactions, type, query]);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <History size={15} />
          </span>
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              تاریخچه تراکنش‌ها
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              {faNum(rows.length)} رکورد • حذف هر رکورد موجودی را خودکار برمی‌گرداند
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
              placeholder="جستجوی تاریخ یا توضیح…"
              className="h-9 w-44 rounded-xl border border-slate-200 bg-slate-50 pr-8 pl-2 text-[11px] outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <select
            value={type}
            onChange={(event) => setType(event.target.value as 'all' | TxType)}
            className={SELECT_CLASS}
            aria-label="فیلتر نوع تراکنش"
          >
            <option value="all">همه انواع</option>
            {TX_TYPE_KEYS.map((key) => (
              <option key={key} value={key}>
                {TX_TYPES[key].short}
              </option>
            ))}
          </select>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={History}
            title="تراکنشی یافت نشد"
            description={
              brand.transactions.length === 0
                ? 'با ثبت اولین فروش یا شارژ انبار، تاریخچه این برند ساخته می‌شود.'
                : 'فیلتر نوع یا عبارت جستجو را تغییر دهید.'
            }
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-right text-[11px]">
            <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
              <tr>
                <th className="whitespace-nowrap px-3 py-2.5 font-semibold">تاریخ</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-semibold">ساعت</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-semibold">نوع</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-semibold">تعداد</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-semibold">قیمت واحد</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-semibold">بهای واحد</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-semibold">مبلغ کل</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-semibold">سود</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-semibold">توضیح</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-semibold">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((tx) => {
                const meta = TX_TYPES[tx.type];
                const isSale = tx.type !== 'box_buy';
                const total = tx.qty * tx.unitPrice;
                const profit = tx.qty * (tx.unitPrice - tx.unitCost);
                return (
                  <tr
                    key={tx.id}
                    className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="whitespace-nowrap px-3 py-2.5 font-medium">
                      {formatJalali(tx.date)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-500 dark:text-slate-400">
                      {formatJalali(tx.time)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}
                      >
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
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-500 dark:text-slate-400">
                      {toman(tx.unitCost)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-medium">{toman(total)}</td>
                    <td
                      className={`whitespace-nowrap px-3 py-2.5 font-bold ${
                        !isSale
                          ? 'text-slate-400'
                          : profit >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-500'
                      }`}
                    >
                      {isSale ? toman(profit) : '—'}
                    </td>
                    <td
                      className="max-w-[220px] truncate px-3 py-2.5 text-slate-500 dark:text-slate-400"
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
  );
}
