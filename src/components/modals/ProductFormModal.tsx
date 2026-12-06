import { useMemo, useState } from 'react';
import type { Brand, BrandInput, ThemeKey } from '../../types';
import { useStore } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { BRAND_PRESETS, BRAND_THEMES, THEME_KEYS } from '../../lib/constants';
import { enDigits, faNum, percent, safeInt, toman } from '../../lib/format';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { NumberInput } from '../ui/NumberInput';

const INPUT_CLASS =
  'h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

interface Props {
  brand?: Brand;
  onClose: () => void;
}

export function ProductFormModal({ brand, onClose }: Props) {
  const addBrand = useStore((s) => s.addBrand);
  const updateBrand = useStore((s) => s.updateBrand);
  const brands = useStore((s) => s.brands);
  const notify = useUi((s) => s.notify);

  const [form, setForm] = useState<BrandInput>(() =>
    brand
      ? {
          name: brand.name,
          color: brand.color,
          packetsPerBox: brand.packetsPerBox,
          boxBuyPrice: brand.boxBuyPrice,
          boxSellPrice: brand.boxSellPrice,
          packetBuyPrice: brand.packetBuyPrice,
          packetSellPrice: brand.packetSellPrice,
          barcodeBox: brand.barcodeBox ?? '',
          barcodePack: brand.barcodePack ?? '',
          minBoxAlertThreshold: brand.minBoxAlertThreshold,
        }
      : {
          name: '',
          color: 'rose',
          packetsPerBox: 10,
          boxBuyPrice: 0,
          boxSellPrice: 0,
          packetBuyPrice: 0,
          packetSellPrice: 0,
          barcodeBox: '',
          barcodePack: '',
          minBoxAlertThreshold: undefined,
        },
  );
  const defaultPacketsPerBox =
    brand && brand.packetsPerBox > 0 ? brand.packetsPerBox : 10;
  const [packetsPerBoxInput, setPacketsPerBoxInput] = useState(() =>
    brand && brand.packetsPerBox > 0 ? String(brand.packetsPerBox) : '',
  );
  const packetsPerBoxValue = packetsPerBoxInput
    ? safeInt(packetsPerBoxInput, defaultPacketsPerBox, 50)
    : defaultPacketsPerBox;

  const [autoPacket, setAutoPacket] = useState(() => {
    if (!brand) return true;
    return (
      Math.abs(
        brand.packetBuyPrice - Math.round(brand.boxBuyPrice / Math.max(1, brand.packetsPerBox)),
      ) <= 1
    );
  });

  const [error, setError] = useState<string | null>(null);

  const derived = useMemo(() => {
    const packetsPerBox = Math.max(1, packetsPerBoxValue);
    const profitPerBox = form.boxSellPrice - form.boxBuyPrice;
    const profitPerPack = form.packetSellPrice - form.packetBuyPrice;
    const margin =
      form.boxSellPrice > 0 ? ((form.boxSellPrice - form.boxBuyPrice) / form.boxSellPrice) * 100 : 0;
    return { packetsPerBox, profitPerBox, profitPerPack, margin };
  }, [form, packetsPerBoxValue]);

  const setField = <K extends keyof BrandInput>(field: K, value: BrandInput[K]) => {
    setForm((previous) => {
      const next = { ...previous, [field]: value };
      if (field === 'boxBuyPrice' && autoPacket) {
        next.packetBuyPrice = Math.round(
          Number(value) / Math.max(1, previous.packetsPerBox || 10),
        );
      }
      return next;
    });
    setError(null);
  };

  const applyPreset = (preset: (typeof BRAND_PRESETS)[number]) => {
    setForm((previous) => ({
      ...previous,
      name: preset.name,
      color: preset.color,
      packetsPerBox: preset.packetsPerBox,
      boxBuyPrice: preset.boxBuyPrice,
      boxSellPrice: preset.boxSellPrice,
      packetBuyPrice: preset.packetBuyPrice,
      packetSellPrice: preset.packetSellPrice,
      barcodeBox: preset.barcodeBox ?? '',
      barcodePack: preset.barcodePack ?? '',
    }));
    setPacketsPerBoxInput(String(preset.packetsPerBox));
    setAutoPacket(true);
    setError(null);
    notify(`قالب «${preset.name}» بارگذاری شد.`, 'info');
  };

  const submit = () => {
    const name = form.name.trim();
    if (!name) {
      setError('نام برند را وارد کنید.');
      return;
    }

    const barcodeBox = enDigits(form.barcodeBox.trim());
    const barcodePack = enDigits(form.barcodePack.trim());
    if (barcodeBox && barcodePack && barcodeBox === barcodePack) {
      setError('بارکد باکس و بارکد پاکت نباید یکسان باشند.');
      return;
    }
    const clash = brands.find(
      (b) =>
        b.id !== brand?.id &&
        ((barcodeBox && (enDigits(b.barcodeBox) === barcodeBox || enDigits(b.barcodePack) === barcodeBox)) ||
          (barcodePack && (enDigits(b.barcodeBox) === barcodePack || enDigits(b.barcodePack) === barcodePack))),
    );
    if (clash) {
      setError(`این بارکد قبلاً برای «${clash.name}» ثبت شده است.`);
      return;
    }

    const payload: BrandInput = {
      name,
      color: form.color,
      packetsPerBox: Math.min(50, Math.max(1, packetsPerBoxValue)),
      boxBuyPrice: safeInt(form.boxBuyPrice, 0),
      boxSellPrice: safeInt(form.boxSellPrice, 0),
      packetBuyPrice: safeInt(form.packetBuyPrice, 0),
      packetSellPrice: safeInt(form.packetSellPrice, 0),
      barcodeBox,
      barcodePack,
      minBoxAlertThreshold:
        form.minBoxAlertThreshold !== undefined && form.minBoxAlertThreshold >= 0
          ? Math.min(1000, safeInt(form.minBoxAlertThreshold, 0))
          : undefined,
    };

    if (brand) {
      updateBrand(brand.id, payload);
      notify('اطلاعات برند بروزرسانی شد.');
    } else {
      addBrand(payload);
      notify(`برند «${name}» اضافه شد. برای ثبت موجودی، شارژ انبار کنید.`);
    }
    onClose();
  };

  const isLoss = form.boxSellPrice > 0 && form.boxBuyPrice > form.boxSellPrice;

  return (
    <Modal
      open
      onClose={onClose}
      title={brand ? 'ویرایش سیگار' : 'افزودن سیگار جدید'}
      description="قیمت‌ها به تومان و موجودی بر اساس کوچک‌ترین واحد (پاکت) محاسبه می‌شود."
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            انصراف
          </Button>
          <Button onClick={submit}>{brand ? 'ذخیره تغییرات' : 'افزودن به کاتالوگ'}</Button>
        </>
      }
    >
      <div className="space-y-4">
        {!brand ? (
          <div>
            <p className="mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              برندهای پرتکرار (قالب آماده)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {BRAND_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition hover:border-amber-400 hover:text-amber-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-amber-500 dark:hover:text-amber-400"
                >
                  <span
                    className={`mr-1.5 inline-block h-2 w-2 rounded-full align-middle ${
                      BRAND_THEMES[preset.color].dot
                    }`}
                  />
                  {preset.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
            نام برند سیگار
          </label>
          <input
            autoFocus
            value={form.name}
            onChange={(event) => setField('name', event.target.value)}
            placeholder="مثلاً وینستون قرمز (Winston Red)"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            رنگ تم کارت
          </p>
          <div className="flex flex-wrap gap-2">
            {THEME_KEYS.map((key) => {
              const selected = form.color === key;
              return (
                <button
                  key={key}
                  type="button"
                  title={BRAND_THEMES[key].label}
                  onClick={() => setField('color', key as ThemeKey)}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-[11px] transition ${
                    selected
                      ? 'border-amber-500 ring-2 ring-amber-500/30'
                      : 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-lg bg-gradient-to-br ${BRAND_THEMES[key].gradient}`}
                  />
                  {BRAND_THEMES[key].label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            تعداد پاکت در هر باکس
          </p>
          <div className="flex gap-1.5">
            {[10, 20].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setPacketsPerBoxInput(String(value));
                  setField('packetsPerBox', value);
                }}
                className={`h-9 min-w-[70px] rounded-xl border px-3 text-xs font-bold transition ${
                  form.packetsPerBox === value
                    ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                    : 'border-slate-200 text-slate-600 hover:border-amber-400 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {faNum(value)} پاکت
              </button>
            ))}
            <input
              type="text"
              dir="ltr"
              inputMode="numeric"
              value={packetsPerBoxInput}
              onChange={(event) => {
                const entered = event.currentTarget.value.replace(/[^0-9۰-۹٠-٩]/g, '');
                setPacketsPerBoxInput(entered);
                setField(
                  'packetsPerBox',
                  entered ? safeInt(entered, defaultPacketsPerBox, 50) : defaultPacketsPerBox,
                );
              }}
              className="h-9 w-20 rounded-xl border border-slate-200 bg-white px-2 text-center text-xs font-medium text-slate-900 outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              aria-label="تعداد سفارشی پاکت در هر باکس"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              بارکد باکس (کارتن) — EAN-13
            </label>
            <input
              dir="ltr"
              inputMode="numeric"
              autoComplete="off"
              value={form.barcodeBox}
              onChange={(event) => setField('barcodeBox', event.target.value)}
              placeholder="6261234500011"
              maxLength={32}
              className={`${INPUT_CLASS} font-mono tracking-widest`}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              بارکد پاکت تکی — EAN-13
            </label>
            <input
              dir="ltr"
              inputMode="numeric"
              autoComplete="off"
              value={form.barcodePack}
              onChange={(event) => setField('barcodePack', event.target.value)}
              placeholder="6261234500028"
              maxLength={32}
              className={`${INPUT_CLASS} font-mono tracking-widest`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <NumberInput
            label="قیمت خرید عمده باکس"
            value={form.boxBuyPrice}
            onChange={(value) => setField('boxBuyPrice', value)}
            suffix="تومان"
            quickAdds={[10000, 30000, 50000]}
          />
          <NumberInput
            label="قیمت فروش هر باکس"
            value={form.boxSellPrice}
            onChange={(value) => setField('boxSellPrice', value)}
            suffix="تومان"
            quickAdds={[10000, 30000, 50000]}
            error={
              isLoss ? `این برند با ضرر ${toman(form.boxBuyPrice - form.boxSellPrice)} فروخته می‌شود` : undefined
            }
          />
          <NumberInput
            label="قیمت خرید هر پاکت"
            value={form.packetBuyPrice}
            onChange={(value) => setField('packetBuyPrice', value)}
            suffix="تومان"
            step={500}
            disabled={autoPacket}
            hint={
              autoPacket
                ? `به‌صورت خودکار از خرید باکس÷${faNum(derived.packetsPerBox)} محاسبه شد.`
                : 'قیمت دستی ثبت شد.'
            }
          />
          <NumberInput
            label="قیمت فروش تکی هر پاکت"
            value={form.packetSellPrice}
            onChange={(value) => setField('packetSellPrice', value)}
            suffix="تومان"
            step={500}
            quickAdds={[5000, 10000, 30000]}
          />
        </div>

        <label className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={autoPacket}
            onChange={(event) => {
              const enabled = event.target.checked;
              setAutoPacket(enabled);
              if (enabled) {
                setField(
                  'packetBuyPrice',
                  Math.round(form.boxBuyPrice / Math.max(1, form.packetsPerBox || 10)),
                );
              }
            }}
            className="h-3.5 w-3.5 accent-amber-500"
          />
          محاسبه خودکار قیمت خرید هر پاکت از روی قیمت خرید باکس
        </label>

        {/* Live preview */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/50">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            پیش‌نمایش زنده
          </p>
          <div className="mt-2 grid grid-cols-2 gap-3 text-[11px] sm:grid-cols-4">
            <div>
              <p className="text-slate-500 dark:text-slate-400">سرمایه هر باکس</p>
              <p className="mt-0.5 font-extrabold text-slate-900 dark:text-slate-100">
                {toman(form.boxBuyPrice)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">فروش هر باکس</p>
              <p className="mt-0.5 font-extrabold text-slate-900 dark:text-slate-100">
                {toman(form.boxSellPrice)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">سود هر باکس</p>
              <p
                className="mt-0.5 font-extrabold text-slate-900 dark:text-slate-100">
                {toman(derived.profitPerBox)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">حاشیه سود باکس</p>
              <p
                className="mt-0.5 font-extrabold text-slate-900 dark:text-slate-100">
                {percent(derived.margin)}
              </p>
            </div>
          </div>
          <p className="mt-2 text-[10px] text-slate-500 dark:text-slate-400">
            سود هر پاکت: <b>{toman(derived.profitPerPack)}</b> • سود فرضی یک باکس کامل به صورت
            پاکت: <b>{toman(derived.profitPerPack * derived.packetsPerBox)}</b>
          </p>
        </div>

        {error ? <p className="text-[11px] font-bold text-rose-500">{error}</p> : null}
      </div>
    </Modal>
  );
}
