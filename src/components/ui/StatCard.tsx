import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

type Accent = 'amber' | 'blue' | 'emerald' | 'rose' | 'purple' | 'slate';

const ACCENTS: Record<Accent, { icon: string; line: string }> = {
  amber: { icon: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', line: 'bg-amber-500' },
  blue: { icon: 'bg-blue-500/10 text-blue-600 dark:text-blue-400', line: 'bg-blue-500' },
  emerald: {
    icon: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    line: 'bg-emerald-500',
  },
  rose: { icon: 'bg-rose-500/10 text-rose-600 dark:text-rose-400', line: 'bg-rose-500' },
  purple: {
    icon: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
    line: 'bg-purple-500',
  },
  slate: { icon: 'bg-slate-500/10 text-slate-600 dark:text-slate-300', line: 'bg-slate-500' },
};

interface StatCardProps {
  title: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: LucideIcon;
  accent?: Accent;
  valueClassName?: string;
}

export function StatCard({
  title,
  value,
  sub,
  icon: Icon,
  accent = 'slate',
  valueClassName = '',
}: StatCardProps) {
  const tone = ACCENTS[accent];
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <span className={`absolute inset-x-0 top-0 h-0.5 ${tone.line}`} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p
            className={`mt-2 truncate text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 ${valueClassName}`}
            title={typeof value === 'string' ? value : undefined}
          >
            {value}
          </p>
        </div>
        {Icon ? (
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone.icon}`}>
            <Icon size={18} />
          </span>
        ) : null}
      </div>
      {sub ? (
        <div className="mt-2 text-[11px] leading-5 text-slate-500 dark:text-slate-400">{sub}</div>
      ) : null}
    </div>
  );
}
