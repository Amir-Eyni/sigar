const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Convert every ASCII digit in a string to a Persian digit. */
export function faDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

/** Convert Persian/Arabic digits back to ASCII digits (for parsing user input). */
export function enDigits(input: string): string {
  return String(input)
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}

const numberFormatter = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 });

/** Format an editable integer with Persian digits and thousands separators. */
export function formatGroupedInputNumber(value: number): string {
  return faNum(value);
}

/** Parse an integer entered with ASCII/Persian digits and optional group separators. */
export function parseGroupedInputNumber(value: string): number | null {
  const normalized = enDigits(value.trim()).replace(/[,\u066c\s]/g, '');
  if (!/^\d+$/.test(normalized)) return null;
  const parsed = Number(normalized);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

/** 1250000 -> "۱٬۲۵۰٬۰۰۰" */
export function faNum(value: number): string {
  if (!Number.isFinite(value)) return '۰';
  return numberFormatter.format(Math.round(value));
}

/** 1250000 -> "۱٬۲۵۰٬۰۰۰ تومان" */
export function toman(value: number): string {
  return `${faNum(value)} تومان`;
}

/** Compact money for KPI cards: "۱۲ میلیون تومان" */
export function compactToman(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${faNum(value / 1_000_000_000)} میلیارد تومان`;
  if (abs >= 1_000_000) return `${faNum(value / 1_000_000)} میلیون تومان`;
  if (abs >= 1_000) return `${faNum(value / 1_000)} هزار تومان`;
  return `${faNum(value)} تومان`;
}

/** 32.5 -> "۳۲٫۵٪" */
export function percent(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return '۰٪';
  return `${value.toLocaleString('fa-IR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  })}٪`;
}

/** Clamp a user-entered number into a safe, finite, non-negative integer. */
export function safeInt(value: unknown, fallback = 0, max = 1_000_000_000_000): number {
  const n = typeof value === 'number' ? value : Number(enDigits(String(value ?? '')));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(0, Math.round(n)));
}

export function downloadJson(filename: string, data: unknown): void {
  const anchor = document.createElement('a');
  anchor.style.display = 'none';
  const json = JSON.stringify(data, null, 2);
  anchor.href = `data:application/json;charset=utf-8,${encodeURIComponent(json)}`;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  setTimeout(() => {
    anchor.remove();
  }, 100);
}
