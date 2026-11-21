import { useMemo, useState } from 'react';
import { AlertTriangle, CalendarClock, PackagePlus, ShoppingCart, Wallet } from 'lucide-react';
import type { Brand, TxType } from '../../types';
import { useStore } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { TX_TYPES, TX_TYPE_KEYS } from '../../lib/constants';
import { availablePackets, getBrandMetrics, salePacketsNeeded } from '../../lib/calculations';
import { faNum, safeInt, toman } from '../../lib/format';
import {
  DATE_SHORTCUTS,
  formatJalali,
  normalizeDate,
  normalizeTime,
  nowTime,
  todayJalali,
} from '../../lib/persianDate';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { NumberInput } from '../ui/NumberInput';

interface Props {
  brand: Brand;
  initialType: TxType;
  onClose: () => void;
}

export function TransactionModal({ brand, initialType, onClose }: Props) {
  const addTransaction = useStore((s) => s.addTransaction);
  const notify = useUi((s) => s.notify);

  const [type, setType] = useState<TxType>(initialType);
  const [qty, setQty] = useState(1);
  const [unitPrice, setUnitPrice] = useState(() => priceFor(initialType, brand));
  const [unitCost, setUnitCost] = useState(() => costFor(initialType, brand));
  const [date, setDate] = useState(() => todayJalali());
  const [time, setTime] = useState(() => nowTime());
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const metrics = useMemo(() => getBrandMetrics(brand), [brand]);
  const available = useMemo(() => availablePackets(brand), [brand]);

  const changeType = (next: TxType) => {
    setType(next);
    setUnitPrice(priceFor(next, brand));
    setUnitCost(costFor(next, brand));
    setErrors({});
  };

  const isSale = type !== 'box_buy';
  const packetsNeeded = salePacketsNeeded(type, qty, brand.packetsPerBox);
  const insufficient = isSale && packetsNeeded > available;

  const totalAmount = qty * unitPrice;
  const tradeProfit = isSale ? qty * (unitPrice - unitCost) : 0;
  const underCost = isSale && unitPrice < unitCost;

  const submit = () => {
    const nextErrors: Record<string, string> = {};

    if (qty <= 0) nextErrors.qty = 'تعداد باید بزرگ‌تر از صفر باشد.';
    if (insufficient) {
      nextErrors.qty = `موجودی کافی نیست (${faNum(available)} پاکت موجود)`;
    }

    const normalizedDate = normalizeDate(date);
    if (!normalizedDate) nextErrors.date = 'تاریخ شمسی معتبر وارد کنید (مثلاً ۱۴۰۵/۰۸/۲۰).';

    const normalizedTime = normalizeTime(time);
    if (!normalizedTime) nextErrors.time = 'ساعت معتبر وارد کنید (بین ۰۰ تا ۲۳).';

    if (unitPrice < 0 || unitCost < 0) nextErrors.price = 'قیمت نمی‌تواند منفی باشد.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    addTransaction(brand.id, {
      type,
      qty: safeInt(qty, 1),
      date: normalizedDate as string,
      time: normalizedTime as string,
      unitPrice: safeInt(unitPrice, 0),
      unitCost: safeInt(unitCost, 0),
      note: note.trim(),
    });

    notify(
      isSale
        ? `${TX_TYPES[type].short} ${faNum(qty)} ثبت شد و موجودی به‌روزرسانی شد.`
        : `شارژ انبار ${faNum(qty)} باکس ثبت شد.`,
    );
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={TX_TYPES[type].label}
      description={`${brand.name} • موجودی فعلی: ${faNum(metrics.remainingFullBoxes)} باکس + ${faNum(metrics.remainingLoosePackets)} پاکت`}
      footer={
        <>
          <div className="mr-auto flex flex-wrap gap-2 text-[11px]">
            <span className="rounded-lg bg-slate-100 px-2 py-1 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              مبلغ کل: {toman(totalAmount)}
            </span>
            {isSale ? (
              <span
                className={`rounded-lg px-2 py-1 font-bold ${
                  tradeProfit >= 0
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'bg-rose-500/10 text-rose-500'
                }`}
              >
                سود این معامله: {toman(tradeProfit)}
              </span>
            ) : null}
          </div>
          <Button variant="outline" onClick={onClose}>
            انصراف
          </Button>
          <Button
            variant={isSale ? 'primary' : 'admin'}
            onClick={submit}
            disabled={insufficient && isSale}
          >
            {isSale ? <ShoppingCart size={15} /> : <PackagePlus size={15} />}
            ثبت تراکنش
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Type */}
        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            نوع عملیات
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {TX_TYPE_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => changeType(key)}
                className={`h-10 rounded-xl border text-[11px] font-bold transition ${
                  type === key
                    ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                    : 'border-slate-200 text-slate-600 hover:border-amber-400 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {TX_TYPES[key].short}
              </button>
            ))}
          </div>
        </div>

        {/* Qty */}
        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            تعداد {type === 'pack_sale' ? 'پاکت' : 'باکس'}
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="number"
              dir="ltr"
              min={1}
              value={qty}
              onChange={(event) => {
                setQty(safeInt(event.target.value, 0, 100000));
                setErrors({});
              }}
              className="h-10 w-24 rounded-xl border border-slate-300 bg-white px-3 text-center text-sm font-bold outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950"
              aria-label="تعداد"
            />
            {[1, 2, 5, 10, 20].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setQty(value);
                  setErrors({});
                }}
                className={`h-8 min-w-[42px] rounded-lg border px-2 text-[11px] font-bold transition ${
                  qty === value
                    ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                    : 'border-slate-200 text-slate-600 hover:border-amber-400 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {faNum(value)}
              </button>
            ))}
          </div>

          <p
            className={`mt-1.5 text-[11px] ${insufficient ? 'font-bold text-rose-500' : 'text-slate-500 dark:text-slate-400'}`}
          >
            {isSale
              ? `این عملیات ${faNum(packetsNeeded)} پاکت مصرف می‌کند • موجودی قابل استفاده: ${faNum(available)} پاکت`
              : 'افزایش موجودی انبار (بدون محدودیت)'}
          </p>
          {errors.qty ? <p className="text-[11px] font-bold text-rose-500">{errors.qty}</p> : null}
        </div>

        {/* Prices */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <NumberInput
            label={isSale ? 'قیمت واحد فروش' : 'قیمت واحد خرید'}
            value={unitPrice}
            onChange={(value) => {
              setUnitPrice(value);
              setErrors({});
            }}
            suffix="تومان"
            step={type === 'pack_sale' ? 500 : 1000}
            error={errors.price}
            hint={
              isSale
                ? type === 'box_sale'
                  ? `قیمت پیش‌فرض فروش باکس: ${toman(brand.boxSellPrice)}`
                  : `قیمت پیش‌فرض فروش پاکت: ${toman(brand.packetSellPrice)}`
                : `قیمت خرید باکس: ${toman(brand.boxBuyPrice)}`
            }
          />
          <NumberInput
            label={isSale ? 'بهای تمام‌شده واحد' : 'بهای تمام‌شده (تکمیلی)'}
            value={unitCost}
            onChange={setUnitCost}
            suffix="تومان"
            step={type === 'pack_sale' ? 500 : 1000}
            hint={
              isSale
                ? 'برای محاسبه دقیق سود همین معامله استفاده می‌شود.'
                : 'برای خرید، بهای تمام‌شده با قیمت خرید یکسان است.'
            }
          />
        </div>

        {underCost ? (
          <div className="flex items-start gap-1.5 rounded-xl bg-rose-500/10 px-3 py-2 text-[11px] text-rose-600 dark:text-rose-400">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            <span>
              قیمت فروش از بهای تمام‌شده کمتر است؛ این معامله {toman(Math.abs(tradeProfit))} زیان
              دارد.
            </span>
          </div>
        ) : null}

        {/* Date & time */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              تاریخ شمسی
            </label>
            <input
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                setErrors({});
              }}
              placeholder="1405/08/20"
              className={`h-10 w-full rounded-xl border bg-white px-3 text-sm text-slate-900 outline-none focus:ring-2 dark:bg-slate-950 dark:text-slate-100 ${
                errors.date
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-300 focus:border-amber-500 focus:ring-amber-500/20 dark:border-slate-700'
              }`}
            />
            <div className="mt-1.5 flex gap-1.5">
              {DATE_SHORTCUTS.map((shortcut) => (
                <button
                  key={shortcut.label}
                  type="button"
                  onClick={() => {
                    setDate(shortcut.getValue());
                    setErrors({});
                  }}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-medium text-slate-600 transition hover:border-amber-400 hover:text-amber-600 dark:border-slate-700 dark:text-slate-300"
                >
                  {shortcut.label} ({formatJalali(shortcut.getValue())})
                </button>
              ))}
            </div>
            {errors.date ? (
              <p className="mt-1 text-[11px] font-bold text-rose-500">{errors.date}</p>
            ) : null}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              ساعت ثبت
            </label>
            <div className="relative">
              <CalendarClock
                size={14}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={time}
                onChange={(event) => {
                  setTime(event.target.value);
                  setErrors({});
                }}
                placeholder="18:30"
                className={`h-10 w-full rounded-xl border bg-white pr-9 pl-3 text-sm text-slate-900 outline-none focus:ring-2 dark:bg-slate-950 dark:text-slate-100 ${
                  errors.time
                    ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                    : 'border-slate-300 focus:border-amber-500 focus:ring-amber-500/20 dark:border-slate-700'
                }`}
              />
            </div>
            <button
              type="button"
              onClick={() => setTime(nowTime())}
              className="mt-1.5 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-medium text-slate-600 transition hover:border-amber-400 hover:text-amber-600 dark:border-slate-700 dark:text-slate-300"
            >
              اکنون
            </button>
            {errors.time ? (
              <p className="mt-1 text-[11px] font-bold text-rose-500">{errors.time}</p>
            ) : null}
          </div>
        </div>

        {/* Note */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
            نام مشتری یا توضیحات
          </label>
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="مثلاً سوپرمارکت ولیعصر / فروش عمده"
            className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        {/* Summary */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] dark:border-slate-800 dark:bg-slate-950/50">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <Wallet size={13} />
            مبلغ: <b>{toman(totalAmount)}</b>
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            موجودی بعد از ثبت:{' '}
            <b className="text-slate-800 dark:text-slate-100">
              {(() => {
                const packetsPerBox = Math.max(1, brand.packetsPerBox);
                const afterPackets = isSale
                  ? Math.max(0, available - packetsNeeded)
                  : available + qty * packetsPerBox;
                return `${faNum(Math.floor(afterPackets / packetsPerBox))} باکس + ${faNum(
                  afterPackets % packetsPerBox,
                )} پاکت`;
              })()}
            </b>
          </span>
          <span className="mr-auto text-slate-500 dark:text-slate-400">
            {formatJalali(normalizeDate(date) ?? date)} {formatJalali(normalizeTime(time) ?? time)}
          </span>
        </div>
      </div>
    </Modal>
  );
}

function priceFor(type: TxType, brand: Brand): number {
  if (type === 'box_sale') return brand.boxSellPrice;
  if (type === 'pack_sale') return brand.packetSellPrice;
  return brand.boxBuyPrice;
}

function costFor(type: TxType, brand: Brand): number {
  if (type === 'pack_sale') return brand.packetBuyPrice || Math.round(brand.boxBuyPrice / Math.max(1, brand.packetsPerBox));
  return brand.boxBuyPrice;
}
