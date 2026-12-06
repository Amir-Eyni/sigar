import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Pencil,
  PackagePlus,
  ReceiptText,
  ShoppingCart,
  Trash2,
  Wallet,
} from 'lucide-react';
import type { Brand } from '../../types';
import { useStore } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { getBrandMetrics } from '../../lib/calculations';
import { BRAND_THEMES } from '../../lib/constants';
import { compactToman, faNum, percent, toman } from '../../lib/format';
import { formatJalali } from '../../lib/persianDate';
import { StatCard } from '../ui/StatCard';
import { ProgressBar } from '../ui/ProgressBar';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { BrandTxHistory } from './BrandTxHistory';
import { DailySalesSummary } from './DailySalesSummary';

export function BrandDetailView({ brandId }: { brandId: string }) {
  const brand = useStore((s) => s.brands.find((b) => b.id === brandId));
  if (!brand) return null;
  const setView = useStore((s) => s.setView);
  const openProduct = useUi((s) => s.openProduct);
  const openTransaction = useUi((s) => s.openTransaction);
  const confirmDeleteBrand = useUi((s) => s.confirmDeleteBrand);

  const metrics = useMemo(() => getBrandMetrics(brand), [brand]);
  const theme = BRAND_THEMES[brand.color];
  const outOfStock = metrics.remainingTotalPackets === 0;

  return (
    <div className="space-y-5">
      {/* Brand header */}
      <section
        className={`overflow-hidden rounded-2xl bg-gradient-to-br ${theme.gradient} p-5 text-white shadow-lg`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setView({ name: 'overview_grid' })}
              className="mb-2 inline-flex items-center gap-1 text-[11px] text-white/80 transition hover:text-white"
            >
              <ArrowRight size={12} />
              بازگشت به ویترین
            </button>
            <h2 className="truncate text-lg font-extrabold sm:text-xl">{brand.name}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="rounded-full bg-white/20 px-2 py-0.5 backdrop-blur">
                {faNum(brand.packetsPerBox)} پاکت در هر باکس
              </span>
              <span className="rounded-full bg-white/20 px-2 py-0.5 backdrop-blur">
                {faNum(metrics.salesCount)} تراکنش فروش
              </span>
              {metrics.lastSaleDate ? (
                <span className="rounded-full bg-white/20 px-2 py-0.5 backdrop-blur">
                  آخرین فروش: {formatJalali(metrics.lastSaleDate)}
                </span>
              ) : null}
              {metrics.isLowStock ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 font-bold text-rose-600">
                  <AlertTriangle size={11} />
                  {outOfStock ? 'بدون موجودی' : 'موجودی کم'}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => openTransaction(brand.id, 'box_sale')}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3 text-[11px] font-bold text-slate-900 transition hover:bg-white/90"
            >
              <ShoppingCart size={14} />
              فروش باکس
            </button>
            <button
              type="button"
              onClick={() => openTransaction(brand.id, 'pack_sale')}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/20 px-3 text-[11px] font-bold text-white backdrop-blur transition hover:bg-white/30"
            >
              <ShoppingCart size={14} />
              فروش پاکت
            </button>
            <button
              type="button"
              onClick={() => openTransaction(brand.id, 'box_buy')}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/20 px-3 text-[11px] font-bold text-white backdrop-blur transition hover:bg-white/30"
            >
              <PackagePlus size={14} />
              شارژ انبار
            </button>
            <button
              type="button"
              onClick={() => openProduct(brand.id)}
              aria-label="ویرایش برند"
              title="ویرایش برند"
              className="grid h-9 w-9 place-items-center rounded-xl bg-white/20 text-white backdrop-blur transition hover:bg-white/30"
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              onClick={() => confirmDeleteBrand(brand.id)}
              aria-label="حذف برند"
              title="حذف برند"
              className="grid h-9 w-9 place-items-center rounded-xl bg-white/20 text-white backdrop-blur transition hover:bg-rose-500"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="درصد موجودی انبار"
          value={percent(metrics.stockPercent, 0)}
          sub={
            <div className="space-y-1.5">
              <ProgressBar
                value={metrics.stockPercent}
                tone={metrics.isLowStock ? 'rose' : 'emerald'}
              />
              <span>
                {faNum(metrics.remainingFullBoxes)} باکس کامل +{' '}
                {faNum(metrics.remainingLoosePackets)} پاکت باز
              </span>
            </div>
          }
          icon={Boxes}
          accent={metrics.isLowStock ? 'rose' : 'purple'}
        />

        <StatCard
          title="باکس و پاکت فروخته‌شده"
          value={`${faNum(metrics.boxesSold)} / ${faNum(metrics.packetsSold)}`}
          sub={`باکس / پاکت • مجموع ${faNum(metrics.totalPacketsSoldAll)} پاکت`}
          icon={ReceiptText}
          accent="amber"
        />

        <StatCard
          title="تحلیل قیمت هر ۱ باکس"
          value={toman(brand.boxSellPrice)}
          sub={
            <span>
              خرید: {toman(brand.boxBuyPrice)} • سود: {toman(metrics.profitPerBox)}
              <br />
              پاکت: خرید {toman(brand.packetBuyPrice)} / فروش {toman(brand.packetSellPrice)}
            </span>
          }
          icon={Wallet}
          accent="blue"
        />

        <StatCard
          title="تراز مالی کل این سیگار"
          value={compactToman(metrics.netRealizedProfitOrLoss)}
          valueClassName={
            metrics.netRealizedProfitOrLoss >= 0
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-rose-500'
          }
          sub={
            <span>
              فروش: {toman(metrics.totalSalesRevenue)}
              <br />
              بهای تمام‌شده: {toman(metrics.costOfGoodsSold)}
            </span>
          }
          icon={Wallet}
          accent={metrics.netRealizedProfitOrLoss >= 0 ? 'emerald' : 'rose'}
        />
      </section>

      <BrandTxHistory brand={brand} />

      <DailySalesSummary brand={brand} />

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="info">سرمایه خرید: {toman(metrics.totalPurchaseCost)}</Badge>
          <Badge tone="warning">ارزش موجودی: {toman(metrics.inventoryValue)}</Badge>
          <Badge tone={metrics.netRealizedProfitOrLoss >= 0 ? 'success' : 'danger'}>
            سود خالص: {toman(metrics.netRealizedProfitOrLoss)}
          </Badge>
        </div>
        <Button size="sm" variant="outline" onClick={() => openTransaction(brand.id, 'box_buy')}>
          <PackagePlus size={14} />
          ثبت خرید جدید
        </Button>
      </div>
    </div>
  );
}
