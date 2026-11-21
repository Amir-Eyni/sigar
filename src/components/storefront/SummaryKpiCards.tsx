import { Boxes, ReceiptText, Scale, Wallet } from 'lucide-react';
import type { Brand } from '../../types';
import { getPortfolioMetrics } from '../../lib/calculations';
import { compactToman, faNum, toman } from '../../lib/format';
import { StatCard } from '../ui/StatCard';

export function SummaryKpiCards({ brands }: { brands: Brand[] }) {
  const p = getPortfolioMetrics(brands);
  const isProfit = p.netRealizedProfitOrLoss >= 0;

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="شاخص‌های کل">
      <StatCard
        title="میزان خرید کل (سرمایه)"
        value={compactToman(p.totalPurchaseCost)}
        sub={`کل باکس خریداری‌شده: ${faNum(p.totalBoxesBought)} باکس`}
        icon={Wallet}
        accent="blue"
      />

      <StatCard
        title="میزان فروش کل (باکس + پاکت)"
        value={compactToman(p.totalSalesRevenue)}
        sub={`باکس: ${faNum(p.boxesSold)} • پاکت: ${faNum(p.packetsSold)}`}
        icon={ReceiptText}
        accent="amber"
      />

      <StatCard
        title="تراز سود و ضرر خالص کل"
        value={compactToman(p.netRealizedProfitOrLoss)}
        valueClassName={isProfit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}
        sub={
          <span>
            سود: <b className="text-emerald-600 dark:text-emerald-400">{toman(p.totalProfit)}</b>
            {' • '}
            ضرر: <b className="text-rose-500">{toman(p.totalLoss)}</b>
          </span>
        }
        icon={Scale}
        accent={isProfit ? 'emerald' : 'rose'}
      />

      <StatCard
        title="موجودی کل انبار و فروش‌رفته"
        value={`${faNum(p.remainingFullBoxes)} باکس + ${faNum(p.remainingLoosePackets)} پاکت`}
        valueClassName="text-lg"
        sub={
          <span>
            ارزش موجودی: <b>{compactToman(p.inventoryValue)}</b>
            <br />
            فروش‌رفته: {faNum(p.boxesSold)} باکس و {faNum(p.packetsSold)} پاکت
          </span>
        }
        icon={Boxes}
        accent="purple"
      />
    </section>
  );
}
