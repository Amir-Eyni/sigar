import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  PackagePlus,
  PackageSearch,
  Percent,
  Wallet,
  FileSpreadsheet,
  RefreshCw,
  TrendingUp,
  PieChart as PieIcon,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  Building2,
  Users,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useStore } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { useAuth } from '../../lib/auth';
import { biAnalyticsApi } from '../../api';
import { getBrandMetrics, getPortfolioMetrics, marginPercent } from '../../lib/calculations';
import { BRAND_THEMES } from '../../lib/constants';
import { compactToman, faNum, percent, toman } from '../../lib/format';
import { daysAgoJalali, formatJalali } from '../../lib/persianDate';
import { StatCard } from '../ui/StatCard';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import type { BiOverviewData } from '../../types';
import * as XLSX from 'xlsx';

const PIE_COLORS = ['#10b981', '#3b82f6', '#f43f5e', '#f59e0b', '#8b5cf6', '#06b6d4'];

/** Chart axes are narrow, so drop the Latin parenthetical from brand names. */
function compactBrandName(name: string): string {
  const cleaned = name.replace(/\s*\([^)]*\)\s*/g, '').trim() || name;
  return cleaned.length > 18 ? `${cleaned.slice(0, 18)}...` : cleaned;
}

export function AdminAnalytics() {
  const brands = useStore((s) => s.brands);
  const customers = useStore((s) => s.customers);
  const invoices = useStore((s) => s.invoices);
  const openTransaction = useUi((s) => s.openTransaction);
  const notify = useUi((s) => s.notify);
  const { isAuthenticated } = useAuth();

  const [biData, setBiData] = useState<BiOverviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [daysFilter, setDaysFilter] = useState(30);
  const requestSeq = useRef(0);

  // Fetch from BI API when online
  const loadBiOverview = async () => {
    if (!isAuthenticated) {
      requestSeq.current += 1;
      setBiData(null);
      return;
    }
    const seq = ++requestSeq.current;
    setLoading(true);
    try {
      const data = await biAnalyticsApi.getOverview(daysFilter);
      if (requestSeq.current === seq) setBiData(data);
    } catch (err: any) {
      console.warn('BI Overview API error, falling back to local calculation:', err);
      if (requestSeq.current === seq) setBiData(null);
    } finally {
      if (requestSeq.current === seq) setLoading(false);
    }
  };

  useEffect(() => {
    loadBiOverview();
  }, [isAuthenticated, daysFilter]);

  // Local calculation & fallback
  const localAnalytics = useMemo(() => {
    const list = brands.map((brand) => ({ brand, metrics: getBrandMetrics(brand) }));
    const portfolio = getPortfolioMetrics(brands);
    const sorted = [...list].sort(
      (a, b) => b.metrics.netRealizedProfitOrLoss - a.metrics.netRealizedProfitOrLoss,
    );

    // Build daily series from brand transactions (only the selected window)
    const cutoffDate = daysAgoJalali(daysFilter);
    const dateMap = new Map<string, { date: string; revenue: number; profit: number }>();
    for (const b of brands) {
      for (const t of b.transactions) {
        if (t.type === 'box_sale' || t.type === 'pack_sale') {
          if (t.date < cutoffDate) continue;
          if (!dateMap.has(t.date)) {
            dateMap.set(t.date, { date: t.date, revenue: 0, profit: 0 });
          }
          const entry = dateMap.get(t.date)!;
          const rev = t.qty * t.unitPrice;
          const prof = t.qty * (t.unitPrice - t.unitCost);
          entry.revenue += rev;
          entry.profit += prof;
        }
      }
    }
    const localDailySeries = Array.from(dateMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );

    // ABC Classification (cumulative profit share, same rules as the API)
    const totalProfit =
      sorted.reduce((sum, r) => sum + Math.max(0, r.metrics.netRealizedProfitOrLoss), 0) || 1;
    let runningSum = 0;
    const abc = sorted.map((row, index) => {
      const p = Math.max(0, row.metrics.netRealizedProfitOrLoss);
      const shareOfTotal = Math.round((p / totalProfit) * 100);
      runningSum += p;
      const cumulativeShare = Math.round((runningSum / totalProfit) * 100);
      let category: 'A' | 'B' | 'C' = 'A';
      if (index > 0) {
        if (cumulativeShare > 90) category = 'C';
        else if (cumulativeShare > 70) category = 'B';
      }
      return {
        ...row,
        revenue: row.metrics.totalSalesRevenue,
        profit: row.metrics.netRealizedProfitOrLoss,
        marginPercent:
          row.metrics.totalSalesRevenue > 0
            ? Math.round(
                (row.metrics.netRealizedProfitOrLoss / row.metrics.totalSalesRevenue) * 100,
              )
            : 0,
        soldBoxes: row.metrics.boxesSold,
        soldPacks: row.metrics.packetsSold,
        shareOfTotal,
        cumulativeShare,
        category,
      };
    });

    return {
      rows: list,
      totals: portfolio,
      margin: marginPercent(portfolio.totalSalesRevenue, portfolio.costOfGoodsSold),
      ranked: sorted,
      abc,
      dailySeries: localDailySeries,
      lowStock: list
        .filter((row) => row.metrics.isLowStock)
        .sort((a, b) => a.metrics.remainingFullBoxes - b.metrics.remainingFullBoxes),
      deadStock: list.filter((row) => row.metrics.boxesSold + row.metrics.packetsSold === 0),
    };
  }, [brands, daysFilter]);

  // Window totals derived from the server data (falls back to local numbers
  // when the API is unavailable) so the KPI cards follow the time filter.
  const windowTotals = useMemo(() => {
    if (!biData) return null;
    const rows = biData.abcClassification;
    const revenue = rows.reduce((sum, row) => sum + row.revenue, 0);
    const profit = rows.reduce((sum, row) => sum + row.profit, 0);
    return {
      revenue,
      profit,
      cost: revenue - profit,
      margin: revenue > 0 ? (profit / revenue) * 100 : 0,
    };
  }, [biData]);

  const hasAbcSales = useMemo(() => {
    const rows: any[] = biData?.abcClassification?.length
      ? biData.abcClassification
      : localAnalytics.abc;
    return rows.some(
      (b) =>
        (b.revenue ?? b.metrics?.totalSalesRevenue ?? 0) !== 0 ||
        (b.profit ?? b.metrics?.netRealizedProfitOrLoss ?? 0) !== 0,
    );
  }, [biData, localAnalytics.abc]);

  // Chart data: prefer BI server data, fallback to local
  const timeSeriesData = useMemo(() => {
    if (biData?.dailyTimeSeries && biData.dailyTimeSeries.length > 0) {
      return biData.dailyTimeSeries;
    }
    return localAnalytics.dailySeries;
  }, [biData, localAnalytics.dailySeries]);

  const brandRankingChartData = useMemo(() => {
    if (biData?.abcClassification && biData.abcClassification.length > 0) {
      return biData.abcClassification.map((b) => ({
        name: compactBrandName(b.brandName),
        profit: b.profit,
        revenue: b.revenue,
        margin: b.marginPercent,
        category: b.category,
      }));
    }
    return localAnalytics.abc.map((r) => ({
      name: compactBrandName(r.brand.name),
      profit: r.profit,
      revenue: r.revenue,
      margin: r.marginPercent,
      category: r.category,
    }));
  }, [biData, localAnalytics.abc]);

  // Payment Breakdown Pie Data
  const paymentChartData = useMemo(() => {
    if (biData?.paymentMethods) {
      const methods = biData.paymentMethods;
      return [
        { name: 'نقدی', value: methods.PAID_CASH?.totalAmount ?? 0 },
        { name: 'کارتخوان (POS)', value: methods.PAID_POS?.totalAmount ?? 0 },
        { name: 'نسیه (دفتری)', value: methods.CREDIT_DEBT?.totalAmount ?? 0 },
        { name: 'اقساطی / جزئی', value: methods.PARTIAL?.totalAmount ?? 0 },
      ].filter((p) => p.value > 0);
    }
    const counts: Record<string, number> = { نقدی: 0, کارتخوان: 0, نسیه: 0, جزئی: 0 };
    for (const inv of invoices) {
      if (inv.paymentStatus === 'PAID_CASH') counts['نقدی'] += inv.totalPayable;
      else if (inv.paymentStatus === 'PAID_POS') counts['کارتخوان'] += inv.totalPayable;
      else if (inv.paymentStatus === 'CREDIT_DEBT') counts['نسیه'] += inv.totalPayable;
      else counts['جزئی'] += inv.totalPayable;
    }
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .filter((p) => p.value > 0);
  }, [biData, invoices]);

  // Warehouse Distribution
  const warehouseRows = useMemo(() => {
    if (biData?.warehouseDistribution && biData.warehouseDistribution.length > 0) {
      return biData.warehouseDistribution;
    }
    return [
      {
        id: 'local-main',
        name: 'انبار مرکزی',
        code: 'MAIN',
        isDefault: true,
        boxes: localAnalytics.totals.remainingFullBoxes,
        packs: localAnalytics.totals.remainingLoosePackets,
        value: localAnalytics.totals.inventoryValue,
        sharePercent: 100,
      },
    ];
  }, [biData, localAnalytics.totals]);

  // Export Full BI to Excel
  const handleExportBiExcel = () => {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Summary & Metrics
    const summaryRevenue = windowTotals?.revenue ?? localAnalytics.totals.totalSalesRevenue;
    const summaryCost = windowTotals?.cost ?? localAnalytics.totals.costOfGoodsSold;
    const summaryProfit = windowTotals?.profit ?? localAnalytics.totals.netRealizedProfitOrLoss;
    const summaryMargin = windowTotals?.margin ?? localAnalytics.margin;
    const summaryRows = [
      { شاخص: 'کل فروش ناخالص (تومان)', مقدار: summaryRevenue },
      { شاخص: 'بهای تمام شده کالای فروش رفته (تومان)', مقدار: summaryCost },
      { شاخص: 'سود خالص کل (تومان)', مقدار: summaryProfit },
      { شاخص: 'درصد حاشیه سود کل', مقدار: `${Math.round(summaryMargin * 10) / 10}%` },
      { شاخص: 'ارزش ریالی موجودی انبار (تومان)', مقدار: localAnalytics.totals.inventoryValue },
      { شاخص: 'تعداد کل باکس‌های موجود', مقدار: localAnalytics.totals.remainingFullBoxes },
      { شاخص: 'تعداد کل پاکت‌های تکی موجود', مقدار: localAnalytics.totals.remainingLoosePackets },
      { شاخص: 'تعداد اقلام مشمول هشدار کسری', مقدار: localAnalytics.totals.lowStockCount },
    ];
    const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'خلاصه حسابداری');

    // Sheet 2: Brand ABC & Profit Ranking
    const brandRows = (biData?.abcClassification || localAnalytics.abc).map((b: any) => ({
      'نام برند': b.brandName || b.brand?.name,
      'دسته‌بندی ABC': b.category,
      'فروش ناخالص (تومان)': b.revenue ?? b.metrics?.totalSalesRevenue,
      'سود خالص (تومان)': b.profit ?? b.metrics?.netRealizedProfitOrLoss,
      'حاشیه سود (%)': b.marginPercent ?? 0,
      'باکس فروخته شده': b.soldBoxes ?? b.metrics?.boxesSold,
      'پاکت فروخته شده': b.soldPacks ?? b.metrics?.packetsSold,
    }));
    const wsBrands = XLSX.utils.json_to_sheet(brandRows);
    XLSX.utils.book_append_sheet(wb, wsBrands, 'تحلیل سود و رتبه‌بندی ABC');

    // Sheet 3: Smart Reorder & Dead-Stock
    if (biData?.smartReorderAndDeadStock) {
      const reorderRows = biData.smartReorderAndDeadStock.map((r) => ({
        'نام برند': r.brandName,
        'باکس باقی‌مانده': r.remainingBoxes,
        'پاکت باقی‌مانده': r.remainingPacks,
        'نرخ مصرف روزانه (Burn Rate)': r.dailyBurnRate,
        'تخمین روزهای باقی‌مانده': r.estimatedDaysLeft ?? 'نامحدود / بدون فروش',
        'سفارش پیشنهادی (باکس)': r.recommendedOrderBoxes,
        'سرمایه راکد (تومان)': r.capitalTiedUp,
        'وضعیت خواب سرمایه': r.isDeadStock ? 'راکد / خواب سرمایه' : 'فعال',
      }));
      const wsReorder = XLSX.utils.json_to_sheet(reorderRows);
      XLSX.utils.book_append_sheet(wb, wsReorder, 'پیش‌بینی سفارش و خواب سرمایه');
    }

    XLSX.writeFile(wb, `Sigar_BI_Analytics_${Date.now()}.xlsx`);
    notify('گزارش هوش تجاری با موفقیت به فرمت اکسل صادر شد', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Title & Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-black text-slate-900 sm:text-2xl dark:text-slate-100">
            داشبورد هوش تجاری (BI) و تحلیل مالی پیشرفته
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">
            روند روزانه سود و فروش، رتبه‌بندی سودآوری ABC، تحلیل خواب سرمایه و توزیع انبارها
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isAuthenticated && (
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 text-xs dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setDaysFilter(7)}
                className={`rounded-lg px-2.5 py-1 font-bold transition ${
                  daysFilter === 7 ? 'bg-rose-500 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                ۷ روز
              </button>
              <button
                type="button"
                onClick={() => setDaysFilter(30)}
                className={`rounded-lg px-2.5 py-1 font-bold transition ${
                  daysFilter === 30 ? 'bg-rose-500 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                ۳۰ روز
              </button>
              <button
                type="button"
                onClick={() => setDaysFilter(90)}
                className={`rounded-lg px-2.5 py-1 font-bold transition ${
                  daysFilter === 90 ? 'bg-rose-500 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                ۹۰ روز
              </button>
            </div>
          )}

          <Button variant="outline" size="sm" onClick={loadBiOverview} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>بروزرسانی</span>
          </Button>

          <Button size="sm" onClick={handleExportBiExcel} className="gap-1.5">
            <FileSpreadsheet size={15} />
            <span>خروجی جامع اکسل (.xlsx)</span>
          </Button>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="حاشیه سود کل (Margin %)"
          value={percent(windowTotals ? windowTotals.margin : localAnalytics.margin)}
          sub={`فروش ${compactToman(windowTotals ? windowTotals.revenue : localAnalytics.totals.totalSalesRevenue)} • بهای تمام‌شده ${compactToman(windowTotals ? windowTotals.cost : localAnalytics.totals.costOfGoodsSold)}`}
          icon={Percent}
          accent={(windowTotals ? windowTotals.margin : localAnalytics.margin) >= 0 ? 'emerald' : 'rose'}
        />
        <StatCard
          title="ارزش موجودی فعلی انبارها"
          value={compactToman(biData?.totalInventoryValue ?? localAnalytics.totals.inventoryValue)}
          sub={`${faNum(localAnalytics.totals.remainingFullBoxes)} باکس + ${faNum(localAnalytics.totals.remainingLoosePackets)} پاکت در انبار`}
          icon={Boxes}
          accent="purple"
        />
        <StatCard
          title="سود خالص کل (Net Profit)"
          value={compactToman(windowTotals ? windowTotals.profit : localAnalytics.totals.netRealizedProfitOrLoss)}
          valueClassName={
            (windowTotals ? windowTotals.profit : localAnalytics.totals.netRealizedProfitOrLoss) >= 0
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-rose-500'
          }
          sub={
            windowTotals
              ? `سود تحقق‌یافته در بازه ${faNum(daysFilter)} روز اخیر`
              : `سود ناخالص: ${compactToman(localAnalytics.totals.totalProfit)}`
          }
          icon={Wallet}
          accent={(windowTotals ? windowTotals.profit : localAnalytics.totals.netRealizedProfitOrLoss) >= 0 ? 'emerald' : 'rose'}
        />
        <StatCard
          title="هشدار موجودی کم"
          value={`${faNum(localAnalytics.totals.lowStockCount)} برند`}
          sub="برندهای با کمتر از ۵ باکس موجود"
          icon={AlertTriangle}
          accent={localAnalytics.totals.lowStockCount > 0 ? 'rose' : 'slate'}
        />
      </section>

      {/* Interactive Charts: Chart 1 (Daily Revenue vs Profit) */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <TrendingUp size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                روند زمانی فروش و سود خالص روزانه (Daily Revenue vs. Net Profit)
              </h2>
              <span className="text-[11px] text-slate-400">نمودار ترکیبی فروش ناخالص در برابر سود تحقق‌یافته</span>
            </div>
          </div>
        </div>

        <div className="mt-6 h-72 w-full" dir="ltr">
          {timeSeriesData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeriesData} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={11}
                  tickFormatter={(val) => `${(val / 1000000).toFixed(1)}M`}
                />
                <Tooltip
                  formatter={(value: any) => [`${toman(Number(value))}`, '']}
                  labelFormatter={(lbl) => `تاریخ: ${lbl}`}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    borderRadius: '12px',
                    border: 'none',
                    color: '#fff',
                    direction: 'rtl',
                    fontFamily: 'Vazirmatn, sans-serif',
                  }}
                />
                <Legend
                  formatter={(value) => (value === 'revenue' ? 'فروش ناخالص' : 'سود خالص')}
                  wrapperStyle={{ paddingTop: '10px' }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorRev)"
                />
                <Area
                  type="monotone"
                  dataKey="profit"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorProfit)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              داده زمانی کافی برای نمایش نمودار وجود ندارد.
            </div>
          )}
        </div>
      </div>

      {/* Row with 2 Columns: Chart 2 (Horizontal Bar Profitability) & Chart 3 (Pie Charts) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Horizontal Bar Chart: Brand Profitability */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <BarChart3 size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                مقایسه سودآوری برندها (Brand Net Profit Ranking)
              </h2>
              <span className="text-[11px] text-slate-400">سود خالص تحقق‌یافته هر برند سیگار</span>
            </div>
          </div>

          <div className="mt-5 h-64 w-full" dir="ltr">
            {brandRankingChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  layout="vertical"
                  data={brandRankingChartData}
                  margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                >
                  <XAxis
                    type="number"
                    stroke="#94a3b8"
                    fontSize={11}
                    tickFormatter={(val) => `${(val / 1000000).toFixed(1)}M`}
                  />
                  <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={11} width={110} />
                  <Tooltip
                    formatter={(val: any) => [`${toman(Number(val))}`, 'سود خالص']}
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      borderRadius: '12px',
                      border: 'none',
                      color: '#fff',
                      direction: 'rtl',
                      fontFamily: 'Vazirmatn, sans-serif',
                    }}
                  />
                  <Bar dataKey="profit" fill="#8b5cf6" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center px-6 text-center text-xs text-slate-400">
                پس از افزودن محصول و ثبت فروش، رتبه‌بندی سودآوری اینجا نمایش داده می‌شود.
              </div>
            )}
          </div>
        </div>

        {/* Donut Chart: Payment Methods Share */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <PieIcon size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                سهم روش‌های پرداخت فاکتورها
              </h2>
              <span className="text-[11px] text-slate-400">نقدی، کارتخوان، نسیه دفتری و اقساطی</span>
            </div>
          </div>

          <div className="mt-5 h-64 w-full" dir="ltr">
            {paymentChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {paymentChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any) => [`${toman(Number(val))}`, 'مبلغ کل']}
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      borderRadius: '12px',
                      border: 'none',
                      color: '#fff',
                      direction: 'rtl',
                      fontFamily: 'Vazirmatn, sans-serif',
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center px-6 text-center text-xs text-slate-400">
                هنوز فاکتوری ثبت نشده است؛ پس از اولین فروش در صندوق (POS)، سهم روش‌های پرداخت اینجا نمایش داده می‌شود.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Warehouse Distribution */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Building2 size={18} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              توزیع موجودی بین انبارها (Warehouse Distribution)
            </h2>
            <span className="text-[11px] text-slate-400">
              ارزش ریالی و سهم هر انبار از کل موجودی
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {warehouseRows.map((wh) => (
            <div
              key={wh.id}
              className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                    {wh.name}
                    {wh.isDefault ? (
                      <span className="rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-bold text-amber-600 dark:text-amber-400">
                        پیش‌فرض
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-400">کد: {wh.code}</p>
                </div>
                <span className="shrink-0 font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
                  {toman(wh.value)}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  {faNum(wh.boxes)} باکس + {faNum(wh.packs)} پاکت
                </span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {faNum(wh.sharePercent)}٪
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-700/70">
                <div
                  className="h-full rounded-full bg-blue-500"
                  style={{ width: `${Math.min(100, Math.max(0, wh.sharePercent))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ABC Classification Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <Layers size={18} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              تحلیل سودآوری ماتریس ABC (ABC Profitability Classification)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              دسته A: موتور اصلی سود (تا ۷۰٪) • دسته B: سودآوری متوسط (تا ۹۰٪) • دسته C: دمِ کم‌سود (۱۰٪ پایانی)
            </p>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 dark:border-slate-800">
                <th className="py-2.5 pr-3 font-semibold">رتبه</th>
                <th className="py-2.5 px-3 font-semibold">برند سیگار</th>
                <th className="py-2.5 px-3 font-semibold">دسته‌بندی ABC</th>
                <th className="py-2.5 px-3 font-semibold">فروش ناخالص</th>
                <th className="py-2.5 px-3 font-semibold">سود خالص</th>
                <th className="py-2.5 px-3 font-semibold">حاشیه سود (%)</th>
                <th className="py-2.5 pl-3 font-semibold">فروش کل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {!hasAbcSales ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-400">
                    در بازه {faNum(daysFilter)} روز اخیر فروشی ثبت نشده است؛ بازه زمانی دیگری را انتخاب کنید.
                  </td>
                </tr>
              ) : (
                (biData?.abcClassification || localAnalytics.abc).map((item: any, idx: number) => {
                const category = item.category || 'A';
                return (
                  <tr key={item.brandId || item.brand?.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3 pr-3 font-mono font-bold text-slate-400">
                      {faNum(idx + 1)}
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-900 dark:text-slate-100">
                      {item.brandName || item.brand?.name}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-black ${
                          category === 'A'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : category === 'B'
                              ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                              : 'bg-slate-500/10 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        گروه {category}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-800 dark:text-slate-200">
                      {toman(item.revenue || item.metrics?.totalSalesRevenue || 0)}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {toman(item.profit || item.metrics?.netRealizedProfitOrLoss || 0)}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 dark:text-slate-300">
                      {faNum(item.marginPercent ?? 0)}%
                    </td>
                    <td className="py-3 pl-3 text-slate-500">
                      {faNum(item.soldBoxes ?? item.metrics?.boxesSold ?? 0)} باکس +{' '}
                      {faNum(item.soldPacks ?? item.metrics?.packetsSold ?? 0)} پاکت
                    </td>
                  </tr>
                );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Smart Reorder & Dead-Stock Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Smart Reorder AI */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                پیش‌بینی هوشمند سفارش خرید و نرخ مصرف روزانه (Burn Rate AI)
              </h2>
              <span className="text-[11px] text-slate-400">
                محاسبه خودکار میانگین مصرف روزانه و تخمین دقیق روزهای باقیمانده تا اتمام کالا
              </span>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 dark:border-slate-800">
                  <th className="py-2.5 pr-2 font-semibold">برند</th>
                  <th className="py-2.5 px-2 font-semibold">موجودی فعلی</th>
                  <th className="py-2.5 px-2 font-semibold">نرخ مصرف روزانه</th>
                  <th className="py-2.5 px-2 font-semibold">اتمام تقریبی</th>
                  <th className="py-2.5 pl-2 font-semibold">سفارش پیشنهادی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {(biData?.smartReorderAndDeadStock || []).length > 0 ? (
                  biData?.smartReorderAndDeadStock.map((r) => (
                    <tr key={r.brandId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="py-2.5 pr-2 font-bold text-slate-900 dark:text-slate-100">
                        {r.brandName}
                      </td>
                      <td className="py-2.5 px-2 font-medium text-slate-800 dark:text-slate-200">
                        {faNum(r.remainingBoxes)} باکس و {faNum(r.remainingPacks)} پاکت
                      </td>
                      <td className="py-2.5 px-2 font-mono text-slate-600 dark:text-slate-400">
                        {faNum(r.dailyBurnRate)} پاکت / روز
                      </td>
                      <td className="py-2.5 px-2">
                        {r.estimatedDaysLeft !== null ? (
                          <span
                            className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                              r.estimatedDaysLeft <= 3
                                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                : r.estimatedDaysLeft <= 7
                                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                  : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            تا {faNum(r.estimatedDaysLeft)} روز دیگر
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">بدون فروش اخیر</span>
                        )}
                      </td>
                      <td className="py-2.5 pl-2 font-bold text-blue-600 dark:text-blue-400">
                        {r.recommendedOrderBoxes > 0 ? `${faNum(r.recommendedOrderBoxes)} باکس` : '-'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-slate-400">
                      در حال حاضر داده‌های کافی برای تحلیل مصرف وجود ندارد.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top 5 Debtors List */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <Users size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                بزرگ‌ترین بدهکاران نسیه
              </h2>
              <span className="text-[11px] text-slate-400">مشتریان با بالاترین مانده بدهی باز</span>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {(biData?.topDebtors || []).length > 0 ? (
              biData?.topDebtors.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-800 dark:text-slate-100">
                      {c.fullName} {c.shopName ? `(${c.shopName})` : ''}
                    </p>
                    <span className="text-[10px] text-slate-400">
                      {c.phone || 'بدون شماره'} {c.dueDate ? `• سررسید: ${formatJalali(c.dueDate)}` : ''}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-rose-600 dark:text-rose-400 shrink-0">
                    {toman(c.openDebt)}
                  </span>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-slate-400">
                هیچ حساب بدهی نسیه بازی وجود ندارد.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
