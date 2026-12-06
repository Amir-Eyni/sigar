import { useMemo, useState } from 'react';
import { Boxes, ChevronLeft, FileSpreadsheet, Pencil, PlusCircle, Search, Trash2 } from 'lucide-react';
import type { Brand } from '../../types';
import { useStore } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { getBrandMetrics } from '../../lib/calculations';
import { faNum, toman } from '../../lib/format';
import { exportInventoryToExcel } from '../../lib/excel';
import { EmptyState } from '../ui/EmptyState';
import { Button } from '../ui/Button';

export function InventoryTable({ brands }: { brands: Brand[] }) {
  const [query, setQuery] = useState('');
  const setView = useStore((s) => s.setView);
  const openProduct = useUi((s) => s.openProduct);
  const confirmDeleteBrand = useUi((s) => s.confirmDeleteBrand);

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return brands
      .map((brand) => ({ brand, metrics: getBrandMetrics(brand) }))
      .filter(({ brand }) => !term || brand.name.toLowerCase().includes(term));
  }, [brands, query]);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
        <div className="relative min-w-[200px] flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="جستجوی نام برند…"
            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950 dark:focus:bg-slate-950"
          />
        </div>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {faNum(rows.length)} برند از {faNum(brands.length)}
        </span>
        {brands.length > 0 ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              exportInventoryToExcel(brands);
              useUi.getState().notify('فایل اکسل موجودی انبار دانلود شد.');
            }}
          >
            <FileSpreadsheet size={14} />
            خروجی اکسل
          </Button>
        ) : null}
        <Button size="sm" variant="outline" onClick={() => openProduct()}>
          <PlusCircle size={14} />
          افزودن
        </Button>
      </div>

      {rows.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={Boxes}
            title="برندی پیدا نشد"
            description={
              brands.length === 0
                ? 'اولین برند سیگار را اضافه کنید تا موجودی و سود آن محاسبه شود.'
                : 'عبارت جستجو را تغییر دهید یا برند جدیدی اضافه کنید.'
            }
            action={
              <Button size="sm" onClick={() => openProduct()}>
                <PlusCircle size={14} />
                افزودن سیگار جدید
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <p className="border-b border-slate-100 px-3 py-1.5 text-[10px] text-slate-400 sm:hidden dark:border-slate-800">
            برای دیدن همه ستون‌ها جدول را افقی بکشید.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-right text-[11px]">
              <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
                <tr>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">برند</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">پاکت / باکس</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">خرید باکس</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">فروش باکس</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">سود باکس</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">خرید پاکت</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">فروش پاکت</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">باکس فروخته</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">پاکت فروخته</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">موجودی</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">ارزش موجودی</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">سود خالص</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-semibold">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map(({ brand, metrics }) => (
                  <tr
                    key={brand.id}
                    className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => setView({ name: 'brand', brandId: brand.id })}
                        className="font-bold text-slate-800 transition hover:text-amber-600 dark:text-slate-100 dark:hover:text-amber-400"
                      >
                        {brand.name}
                      </button>
                      {metrics.isLowStock ? (
                        <span className="mr-1.5 rounded-full bg-rose-500/10 px-1.5 py-0.5 text-[9px] font-bold text-rose-500">
                          {metrics.remainingTotalPackets === 0 ? 'ناموجود' : 'موجودی کم'}
                        </span>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-500 dark:text-slate-400">
                      {faNum(brand.packetsPerBox)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">{toman(brand.boxBuyPrice)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{toman(brand.boxSellPrice)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-bold text-emerald-600 dark:text-emerald-400">
                      {toman(metrics.profitPerBox)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">{toman(brand.packetBuyPrice)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{toman(brand.packetSellPrice)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{faNum(metrics.boxesSold)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{faNum(metrics.packetsSold)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-bold">
                      {faNum(metrics.remainingFullBoxes)}
                      <span className="text-[9px] font-normal text-slate-400">
                        {' '}
                        + {faNum(metrics.remainingLoosePackets)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-500 dark:text-slate-400">
                      {toman(metrics.inventoryValue)}
                    </td>
                    <td
                      className={`whitespace-nowrap px-3 py-2.5 font-bold ${
                        metrics.netRealizedProfitOrLoss >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-500'
                      }`}
                    >
                      {toman(metrics.netRealizedProfitOrLoss)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="مشاهده داشبورد"
                          aria-label="مشاهده داشبورد"
                          onClick={() => setView({ name: 'brand', brandId: brand.id })}
                          className="grid h-7 w-7 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                          <ChevronLeft size={14} />
                        </button>
                        <button
                          type="button"
                          title="ویرایش برند"
                          aria-label="ویرایش برند"
                          onClick={() => openProduct(brand.id)}
                          className="grid h-7 w-7 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          title="حذف برند"
                          aria-label="حذف برند"
                          onClick={() => confirmDeleteBrand(brand.id)}
                          className="grid h-7 w-7 place-items-center rounded-lg text-rose-400 transition hover:bg-rose-500/10 hover:text-rose-500"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
