import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useUi } from '../../store/useUi';
import type { Toast } from '../../store/useUi';

const TONES = {
  success: {
    icon: CheckCircle2,
    box: 'border-emerald-500/30 bg-white text-emerald-600 dark:bg-slate-900',
    text: 'text-slate-800 dark:text-slate-100',
  },
  error: {
    icon: AlertCircle,
    box: 'border-rose-500/30 bg-white text-rose-500 dark:bg-slate-900',
    text: 'text-slate-800 dark:text-slate-100',
  },
  info: {
    icon: Info,
    box: 'border-blue-500/30 bg-white text-blue-500 dark:bg-slate-900',
    text: 'text-slate-800 dark:text-slate-100',
  },
} as const;

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useUi((s) => s.dismissToast);

  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(toast.id), 3800);
    return () => window.clearTimeout(timer);
  }, [toast.id, dismiss]);

  const tone = TONES[toast.tone];
  const Icon = tone.icon;

  return (
    <div
      className={`animate-slide-in pointer-events-auto flex w-72 items-start gap-2 rounded-xl border px-3 py-2.5 shadow-lg ${tone.box}`}
      role="status"
    >
      <Icon size={16} className="mt-0.5 shrink-0" />
      <p className={`flex-1 text-xs leading-5 ${tone.text}`}>{toast.message}</p>
      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        className="text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
        aria-label="بستن پیام"
      >
        <X size={13} />
      </button>
    </div>
  );
}

export function ToastHost() {
  const toasts = useUi((s) => s.toasts);
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed bottom-4 left-4 z-[60] flex flex-col gap-2">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
