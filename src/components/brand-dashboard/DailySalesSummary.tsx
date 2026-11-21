import { useMemo } from 'react';
import { CalendarDays } from 'lucide-react';
import type { Brand } from '../../types';
import { faNum, toman } from '../../lib/format';
import { formatJalali } from '../../lib/persianDate';

interface DayRow {
  date: string;
  boxes: number;
  packs: number;
  revenue: number;
  profit: number;
}

export function DailySalesSummary({ brand }: { brand: Brand }) {
  const { rows, maxRevenue, totalRevenue, totalProfit } = useMemo(() => {
    const map = new Map<string, DayRow>();
    for (const tx of brand.transactions) {
      if (tx.type === 'box_buy') continue;
      const row = map.get(tx.date) ?? {
        date: tx.date,
        boxes: 0,
        packs: 0,
        revenue: 0,
        profit: 0,
      };
      if (tx.type === 'box_sale') row.boxes += tx.qty;
      else row.packs += tx.qty;
      row.revenue += tx.qty * tx.unitPrice;
      row.profit += tx.qty * (tx.unitPrice - tx.unitCost);
      map.set(tx.date, row);
    }

    const list = [...map.values()].sort((a, b) => b.date.localeCompare(a.date));
    return {
      rows: list,
      maxRevenue: Math.max(1, ...list.map((row) => row.revenue)),
      totalRevenue: list.reduce((sum, row) => sum + row.revenue, 0),
      totalProfit: list.reduce((sum, row) => sum + row.profit, 0),
    };
  }, [brand.transactions]);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <CalendarDays size={15} />
          </span>
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              خلاصه فروش روزانه
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              تجمیع فروش به تفکیک تاریخ شمسی (بر اساس قیمت ثبت‌شده در هر تراکنش)
            </p>
          </div>
        </div>
        <div className="flex gap-1.5 text-[10px]">
          <span className="rounded-full bg-slate-100 px-2 py-1 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            فروش: {toman(totalRevenue)}
          </span>
          <span
            className={`rounded-full px-2 py-1 font-bold ${
              totalProfit >= 0
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-rose-500/10 text-rose-500'
            }`}
          >
            سود: {toman(totalProfit)}
          </span>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="px-4 py-6 text-center text-[11px] text-slate-400">
          هنوز فروشی برای این برند ثبت نشده است.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-right text-[11px]">
            <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
              <tr>
                <th className="whitespace-nowrap px-3 py-2.5 font-semibold">تاریخ</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-semibold">باکس</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-semibold">پاکت</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-semibold">فروش روز</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-semibold">سود روز</th>
                <th className="w-40 px-3 py-2.5 font-semibold">سهم از بیشترین فروش</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((row) => (
                <tr key={row.date} className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="whitespace-nowrap px-3 py-2.5 font-bold">
                    {formatJalali(row.date)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">{faNum(row.boxes)}</td>
                  <td className="whitespace-nowrap px-3 py-2.5">{faNum(row.packs)}</td>
                  <td className="whitespace-nowrap px-3 py-2.5">{toman(row.revenue)}</td>
                  <td
                    className={`whitespace-nowrap px-3 py-2.5 font-bold ${
                      row.profit >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-500'
                    }`}
                  >
                    {toman(row.profit)}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{ width: `${Math.max(4, (row.revenue / maxRevenue) * 100)}%` }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 font-bold text-slate-700 dark:bg-slate-950/40 dark:text-slate-200">
              <tr>
                <td className="px-3 py-2.5">جمع کل</td>
                <td className="px-3 py-2.5">
                  {faNum(rows.reduce((sum, row) => sum + row.boxes, 0))}
                </td>
                <td className="px-3 py-2.5">
                  {faNum(rows.reduce((sum, row) => sum + row.packs, 0))}
                </td>
                <td className="px-3 py-2.5">{toman(totalRevenue)}</td>
                <td className="px-3 py-2.5">{toman(totalProfit)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
