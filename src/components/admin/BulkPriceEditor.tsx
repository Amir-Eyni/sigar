import { useEffect, useMemo, useState } from 'react';
import { Check, PackagePlus, Pencil, RotateCcw, TriangleAlert } from 'lucide-react';
import type { Brand } from '../../types';
import { useStore } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { getBrandMetrics } from '../../lib/calculations';
import { BRAND_THEMES } from '../../lib/constants';
import { faNum, toman } from '../../lib/format';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';

interface Draft {
  boxBuyPrice: number;
  boxSellPrice: number;
  packetBuyPrice: number;
  packetSellPrice: number;
  auto: boolean;
}

function buildDraft(brand: Brand): Draft {
  return {
    boxBuyPrice: brand.boxBuyPrice,
    boxSellPrice: brand.boxSellPrice,
    packetBuyPrice: brand.packetBuyPrice,
    packetSellPrice: brand.packetSellPrice,
    auto: true,
  };
}

const CELL_INPUT =
  'h-8 w-28 rounded-lg border border-slate-200 bg-white px-2 text-left text-[11px] font-medium outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950';

export function BulkPriceEditor() {
  const brands = useStore((s) => s.brands);
  const bulkUpdate = useStore((s) => s.bulkUpdate);
  const notify = useUi((s) => s.notify);
  const openTransaction = useUi((s) => s.openTransaction);

  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(brands.map((brand) => [brand.id, buildDraft(brand)])),
  );

  useEffect(() => {
    setDrafts((previous) => {
      const next: Record<string, Draft> = {};
      for (const brand of brands) {
        next[brand.id] = previous[brand.id] ?? buildDraft(brand);
      }
      return next;
    });
  }, [brands]);

  const dirty = useMemo(
    () =>
      brands.filter((brand) => {
        const draft = drafts[brand.id];
        if (!draft) return false;
        return (
          draft.boxBuyPrice !== brand.boxBuyPrice ||
          draft.boxSellPrice !== brand.boxSellPrice ||
          draft.packetBuyPrice !== brand.packetBuyPrice ||
          draft.packetSellPrice !== brand.packetSellPrice
        );
      }),
    [brands, drafts],
  );

  const updateField = (brand: Brand, field: keyof Omit<Draft, 'auto'>, raw: number) => {
    const value = Math.max(0, Math.round(Number.isFinite(raw) ? raw : 0));
    setDrafts((previous) => {
      const draft = previous[brand.id];
      if (!draft) return previous;
      const next: Draft = { ...draft, [field]: value };
      if (field === 'boxBuyPrice' && draft.auto) {
        next.packetBuyPrice = Math.round(value / Math.max(1, brand.packetsPerBox));
      }
      return { ...previous, [brand.id]: next };
    });
  };

  const save = () => {
    if (dirty.length === 0) {
      notify('تغییری برای ذخیره وجود ندارد.', 'info');
      return;
    }
    bulkUpdate(
      brands.map((brand) => {
        const draft = drafts[brand.id] ?? buildDraft(brand);
        return {
          id: brand.id,
          boxBuyPrice: draft.boxBuyPrice,
          boxSellPrice: draft.boxSellPrice,
          packetBuyPrice: draft.packetBuyPrice,
          packetSellPrice: draft.packetSellPrice,
        };
      }),
    );
    notify(`قیمت‌های ${faNum(dirty.length)} برند ذخیره شد.`);
  };

  const reset = () => {
    setDrafts(Object.fromEntries(brands.map((brand) => [brand.id, buildDraft(brand)])));
    notify('ویرایش‌های ذخیره‌نشده بازنشانی شد.', 'info');
  };

  if (brands.length === 0) {
    return (
      <EmptyState
        icon={Pencil}
        title="برندی برای ویرایش وجود ندارد"
        description="ابتدا یک برند سیگار اضافه کنید تا بتوانید قیمت‌های آن را ویرایش کنید."
      />
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
        <div>
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            ویرایش سریع و گروهی قیمت‌ها
          </h3>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            قیمت خرید پاکت در حالت «خودکار» از قیمت خرید باکس تقسیم بر تعداد پاکت محاسبه می‌شود.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={`rounded-full px-2 py-1 text-[10px] font-bold ${
              dirty.length > 0
                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {dirty.length > 0 ? `${faNum(dirty.length)} تغییر ذخیره‌نشده` : 'بدون تغییر'}
          </span>
          <Button size="sm" variant="outline" onClick={reset} disabled={dirty.length === 0}>
            <RotateCcw size={13} />
            بازنشانی
          </Button>
          <Button size="sm" onClick={save} disabled={dirty.length === 0}>
            <Check size={14} />
            ذخیره تغییرات
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-right text-[11px]">
          <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
            <tr>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">برند</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">پاکت / باکس</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">خرید باکس</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">فروش باکس</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">خرید پاکت</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">فروش پاکت</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">سود هر باکس</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">موجودی</th>
              <th className="whitespace-nowrap px-3 py-2.5 font-semibold">شارژ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {brands.map((brand) => {
              const draft = drafts[brand.id] ?? buildDraft(brand);
              const metrics = getBrandMetrics(brand);
              const isDirty = dirty.some((item) => item.id === brand.id);
              const profit = draft.boxSellPrice - draft.boxBuyPrice;
              const theme = BRAND_THEMES[brand.color];
              return (
                <tr
                  key={brand.id}
                  className={
                    isDirty
                      ? 'bg-amber-500/5'
                      : 'transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                  }
                >
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <span className="flex items-center gap-1.5">
                      <span className={`h-2 w-2 rounded-full ${theme.dot}`} />
                      <span className="font-bold text-slate-800 dark:text-slate-100">
                        {brand.name}
                      </span>
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-slate-500 dark:text-slate-400">
                    {faNum(brand.packetsPerBox)}
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      dir="ltr"
                      className={CELL_INPUT}
                      value={draft.boxBuyPrice}
                      min={0}
                      step={1000}
                      onChange={(event) =>
                        updateField(brand, 'boxBuyPrice', Number(event.target.value))
                      }
                      aria-label={`قیمت خرید باکس ${brand.name}`}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      dir="ltr"
                      className={CELL_INPUT}
                      value={draft.boxSellPrice}
                      min={0}
                      step={1000}
                      onChange={(event) =>
                        updateField(brand, 'boxSellPrice', Number(event.target.value))
                      }
                      aria-label={`قیمت فروش باکس ${brand.name}`}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-col gap-1">
                      <input
                        type="number"
                        dir="ltr"
                        className={CELL_INPUT}
                        value={draft.packetBuyPrice}
                        min={0}
                        step={500}
                        onChange={(event) =>
                          updateField(brand, 'packetBuyPrice', Number(event.target.value))
                        }
                        aria-label={`قیمت خرید پاکت ${brand.name}`}
                      />
                      <label className="flex items-center gap-1 text-[9px] text-slate-500 dark:text-slate-400">
                        <input
                          type="checkbox"
                          checked={draft.auto}
                          onChange={(event) =>
                            setDrafts((previous) => ({
                              ...previous,
                              [brand.id]: { ...draft, auto: event.target.checked },
                            }))
                          }
                          className="h-3 w-3 accent-amber-500"
                        />
                        محاسبه خودکار
                      </label>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      dir="ltr"
                      className={CELL_INPUT}
                      value={draft.packetSellPrice}
                      min={0}
                      step={500}
                      onChange={(event) =>
                        updateField(brand, 'packetSellPrice', Number(event.target.value))
                      }
                      aria-label={`قیمت فروش پاکت ${brand.name}`}
                    />
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        profit >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-500'
                      }`}
                    >
                      {profit < 0 ? <TriangleAlert size={12} /> : null}
                      {toman(profit)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <span className="font-bold">{faNum(metrics.remainingFullBoxes)}</span>
                    <span className="text-[9px] text-slate-400">
                      {' '}
                      + {faNum(metrics.remainingLoosePackets)} پاکت
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => openTransaction(brand.id, 'box_buy')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[10px] font-medium text-slate-600 transition hover:border-amber-400 hover:text-amber-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-amber-500 dark:hover:text-amber-400"
                    >
                      <PackagePlus size={12} />
                      شارژ
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2.5 text-[10px] text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
        <span>
          قیمت‌ها به تومان هستند. تغییر قیمت روی سود تراکنش‌های قبلی اثری ندارد (قیمت هر تراکنش
          ذخیره می‌شود).
        </span>
        <Button size="sm" onClick={save} disabled={dirty.length === 0}>
          <Check size={14} />
          ذخیره {dirty.length > 0 ? `(${faNum(dirty.length)})` : ''}
        </Button>
      </div>
    </section>
  );
}
