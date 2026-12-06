import { AlertTriangle, ArrowLeft, PackagePlus, ShoppingCart } from 'lucide-react';
import type { Brand } from '../../types';
import type { BrandMetrics } from '../../lib/calculations';
import { BRAND_THEMES } from '../../lib/constants';
import { compactToman, faNum, toman } from '../../lib/format';
import { Badge } from '../ui/Badge';

interface Props {
  brand: Brand;
  metrics: BrandMetrics;
  onOpen: () => void;
  onSellBox: () => void;
  onSellPack: () => void;
  onCharge: () => void;
}

function Metric({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: 'default' | 'profit' | 'loss';
}) {
  const toneClass =
    tone === 'profit'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tone === 'loss'
        ? 'text-rose-500'
        : 'text-slate-800 dark:text-slate-100';
  return (
    <div className="flex items-center justify-between gap-2 border-b border-dashed border-slate-100 py-1 last:border-0 dark:border-slate-800">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <span className={`font-bold ${toneClass}`}>{value}</span>
    </div>
  );
}

export function CigaretteCard({
  brand,
  metrics,
  onOpen,
  onSellBox,
  onSellPack,
  onCharge,
}: Props) {
  const theme = BRAND_THEMES[brand.color];
  const outOfStock = metrics.remainingTotalPackets === 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900">
      <div className={`bg-gradient-to-br ${theme.gradient} p-4 text-white`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-extrabold" title={brand.name}>
              {brand.name}
            </h3>
            <p className="mt-0.5 text-[10px] text-white/80">
              {faNum(brand.packetsPerBox)} پاکت در هر باکس
            </p>
          </div>
          {metrics.isLowStock ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold backdrop-blur">
              <AlertTriangle size={11} />
              {outOfStock ? 'ناموجود' : 'موجودی کم'}
            </span>
          ) : null}
        </div>

        <div className="mt-3 flex items-end justify-between gap-2">
          <div>
            <p className="text-[10px] text-white/75">موجودی فعلی</p>
            <p className="text-lg font-extrabold leading-6">
              {faNum(metrics.remainingFullBoxes)} باکس
              <span className="mr-1 text-[11px] font-medium text-white/85">
                + {faNum(metrics.remainingLoosePackets)} پاکت
              </span>
            </p>
          </div>
          <div className="text-left">
            <p className="text-[10px] text-white/75">سود خالص</p>
            <p className="text-xs font-bold">{compactToman(metrics.netRealizedProfitOrLoss)}</p>
          </div>
        </div>

        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/25">
          <div
            className="h-full rounded-full bg-white transition-all duration-500"
            style={{ width: `${metrics.stockPercent}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-4 px-4 py-2 text-[11px] sm:grid-cols-2">
        <Metric label="خرید هر باکس" value={toman(brand.boxBuyPrice)} />
        <Metric label="فروش هر باکس" value={toman(brand.boxSellPrice)} />
        <Metric label="سود هر باکس" value={toman(metrics.profitPerBox)} tone="profit" />
        <Metric label="ضرر هر باکس" value={toman(metrics.lossPerBox)} tone="loss" />
        <Metric label="خرید هر پاکت" value={toman(brand.packetBuyPrice)} />
        <Metric label="فروش هر پاکت" value={toman(brand.packetSellPrice)} />
        <Metric label="پاکت فروخته‌شده" value={faNum(metrics.packetsSold)} />
        <Metric
          label="موجودی (باکس + پاکت)"
          value={`${faNum(metrics.remainingFullBoxes)} + ${faNum(metrics.remainingLoosePackets)}`}
        />
        <Metric label="باکس فروخته‌شده" value={faNum(metrics.boxesSold)} />
        <Metric label="فروش کل این سیگار" value={compactToman(metrics.totalSalesRevenue)} />
      </div>

      <div className="mt-auto grid grid-cols-2 gap-1.5 border-t border-slate-100 p-3 dark:border-slate-800">
        <button
          type="button"
          onClick={onSellBox}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-2 py-2 text-[11px] font-bold text-slate-950 transition hover:bg-amber-400"
        >
          <ShoppingCart size={13} />
          فروش باکس
        </button>
        <button
          type="button"
          onClick={onSellPack}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-2 py-2 text-[11px] font-bold text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-400"
        >
          <ShoppingCart size={13} />
          فروش پاکت
        </button>
        <button
          type="button"
          onClick={onCharge}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-2 py-2 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <PackagePlus size={13} />
          شارژ انبار
        </button>
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-2 py-2 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <ArrowLeft size={13} />
          داشبورد
        </button>
      </div>

      {metrics.isLowStock ? (
        <div className="flex items-center justify-between gap-2 border-t border-rose-500/20 bg-rose-500/5 px-4 py-2">
          <Badge tone="danger">{outOfStock ? 'بدون موجودی' : 'موجودی کم'}</Badge>
          <span className="text-[10px] text-rose-500">کمتر از ۵ باکس باقی مانده است</span>
        </div>
      ) : null}
    </article>
  );
}
