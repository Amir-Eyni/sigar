type Tone = 'amber' | 'emerald' | 'rose' | 'blue' | 'slate';

const TONES: Record<Tone, string> = {
  amber: 'bg-amber-500',
  emerald: 'bg-emerald-500',
  rose: 'bg-rose-500',
  blue: 'bg-blue-500',
  slate: 'bg-slate-500',
};

export function ProgressBar({
  value,
  tone = 'amber',
  className = '',
}: {
  value: number;
  tone?: Tone;
  className?: string;
}) {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
  return (
    <div
      className={`h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 ${className}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
    >
      <div
        className={`h-full rounded-full transition-all duration-500 ${TONES[tone]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
