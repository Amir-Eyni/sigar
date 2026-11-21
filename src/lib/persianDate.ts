import { enDigits, faDigits } from './format';

/**
 * Jalali (Persian) date helpers.
 *
 * Storage format is always ASCII, zero padded: `YYYY/MM/DD`, so that plain
 * lexicographic comparison and sorting are chronologically correct.
 * Persian digits are only used for display.
 */
const jalaliFormatter = new Intl.DateTimeFormat('en-u-ca-persian', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function partsOf(date: Date): { y: string; m: string; d: string } {
  const parts = jalaliFormatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return {
    y: get('year').replace(/\D/g, ''),
    m: get('month').padStart(2, '0'),
    d: get('day').padStart(2, '0'),
  };
}

export function toJalali(date: Date): string {
  const { y, m, d } = partsOf(date);
  return `${y}/${m}/${d}`;
}

export function todayJalali(): string {
  return toJalali(new Date());
}

export function daysAgoJalali(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toJalali(d);
}

export function yesterdayJalali(): string {
  return daysAgoJalali(1);
}

export function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Accepts `1405/08/20`, `۱۴۰۵/۸/۲۰`, `1405-8-20` … and returns the canonical
 * zero padded ASCII form, or `null` when the value is not a valid Jalali date.
 */
export function normalizeDate(input: string): string | null {
  const ascii = enDigits(String(input ?? ''))
    .trim()
    .replace(/[.\-\s]/g, '/')
    .replace(/\/+/g, '/');
  const match = ascii.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1300 || year > 1500) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;
  return `${year}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`;
}

export function isValidJalali(input: string): boolean {
  return normalizeDate(input) !== null;
}

/** `1405/08/20` -> `۱۴۰۵/۰۸/۲۰` */
export function formatJalali(date: string): string {
  return faDigits(date);
}

/** Accepts `9:5`, `۰۹:۰۵` … and returns `HH:mm`, or `null` if invalid. */
export function normalizeTime(input: string): string | null {
  const ascii = enDigits(String(input ?? '')).trim().replace(/[.\-]/g, ':');
  const match = ascii.match(/^(\d{1,2}):(\d{1,2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/** Sortable key for a transaction: `YYYY/MM/DD HH:mm`. */
export function dateTimeKey(date: string, time: string): string {
  return `${date} ${time}`;
}

/** Today / yesterday quick labels used in the date picker. */
export const DATE_SHORTCUTS = [
  { label: 'امروز', getValue: todayJalali },
  { label: 'دیروز', getValue: yesterdayJalali },
];
