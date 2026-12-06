import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { faNum, formatGroupedInputNumber, parseGroupedInputNumber } from '../../lib/format';

interface NumberInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  suffix?: string;
  hint?: ReactNode;
  error?: string;
  min?: number;
  max?: number;
  step?: number;
  quickAdds?: number[];
  disabled?: boolean;
}

const INPUT_CLASS =
  'h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-left text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 disabled:bg-slate-100 disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-amber-500';

export function NumberInput({
  label,
  value,
  onChange,
  suffix,
  hint,
  error,
  min = 0,
  max,
  step = 1000,
  quickAdds,
  disabled,
}: NumberInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const safeValue = Number.isFinite(value) ? value : 0;
  const [draft, setDraft] = useState<string | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const lastValueRef = useRef(safeValue);
  const clampValue = (next: number) =>
    Math.min(max ?? Number.MAX_SAFE_INTEGER, Math.max(min, next));
  const displayValue = draft ?? (safeValue === 0 ? '' : formatGroupedInputNumber(safeValue));

  useEffect(() => {
    if (safeValue === lastValueRef.current) return;
    lastValueRef.current = safeValue;
    if (!isFocused) setDraft(null);
  }, [safeValue, isFocused]);

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">{label}</label>
        {suffix ? (
          <span className="text-[11px] text-slate-400 dark:text-slate-500">{suffix}</span>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="text"
        dir="ltr"
        inputMode="numeric"
        role="spinbutton"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={safeValue}
        aria-valuetext={formatGroupedInputNumber(safeValue)}
        className={`${INPUT_CLASS} ${error ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
        value={displayValue}
        disabled={disabled}
        onFocus={() => {
          setIsFocused(true);
          setDraft((current) => current ?? (safeValue === 0 ? '' : formatGroupedInputNumber(safeValue)));
        }}
        onBlur={() => setIsFocused(false)}
        onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          const direction = event.key === 'ArrowUp' ? 1 : -1;
          const next = clampValue(safeValue + direction * step * (event.shiftKey ? 10 : 1));
          setDraft(formatGroupedInputNumber(next));
          onChange(next);
        }}
        onChange={(event) => {
          const input = event.currentTarget;
          const cursor = input.selectionStart ?? input.value.length;
          const digitsBeforeCursor = input.value
            .slice(0, cursor)
            .replace(/[^\d۰-۹٠-٩]/g, '').length;
          const parsed = input.value.trim() ? parseGroupedInputNumber(input.value) : min;

          if (parsed === null) {
            setDraft((current) => current ?? (safeValue === 0 ? '' : formatGroupedInputNumber(safeValue)));
            return;
          }

          const next = clampValue(parsed);
          setDraft(input.value.trim() ? formatGroupedInputNumber(next) : '');
          onChange(next);
          window.requestAnimationFrame(() => {
            const currentInput = inputRef.current;
            if (!currentInput || document.activeElement !== currentInput) return;

            const formatted = formatGroupedInputNumber(next);
            let nextCursor = 0;
            let digitsSeen = 0;
            while (nextCursor < formatted.length && digitsSeen < digitsBeforeCursor) {
              if (/[0-9۰-۹٠-٩]/.test(formatted[nextCursor])) digitsSeen += 1;
              nextCursor += 1;
            }
            currentInput.setSelectionRange(nextCursor, nextCursor);
          });
        }}
      />

      {quickAdds && quickAdds.length > 0 ? (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {quickAdds.map((amount) => (
            <button
              key={amount}
              type="button"
              disabled={disabled}
              onClick={() => onChange((Number.isFinite(value) ? value : 0) + amount)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600 transition hover:border-amber-400 hover:text-amber-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-amber-500 dark:hover:text-amber-400"
            >
              +{faNum(amount / 1000)} هزار
            </button>
          ))}
        </div>
      ) : null}

      {error ? (
        <p className="mt-1 text-[11px] font-medium text-rose-500">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}
