import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Minus,
  Plus,
  ScanLine,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import type { CartLine, PaymentStatus, SaleType } from '../../types';
import { useStore } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { useBarcodeScanner, type BarcodeScanEvent } from '../../hooks/useBarcodeScanner';
import { resolveBarcode } from '../../lib/barcode';
import { availablePackets, getBrandMetrics } from '../../lib/calculations';
import { PAYMENT_STATUSES, PAYMENT_STATUS_KEYS, SALE_TYPES } from '../../lib/constants';
import { faNum, safeInt, toman } from '../../lib/format';
import { newId } from '../../lib/sampleData';
import { Button } from '../ui/Button';
import { NumberInput } from '../ui/NumberInput';
import { EmptyState } from '../ui/EmptyState';
import { ReceiptView } from './ReceiptView';
import { CameraScannerModal } from './CameraScannerModal';

type Qty = Record<string, number>;

export function PosView() {
  const brands = useStore((s) => s.brands);
  const customers = useStore((s) => s.customers);
  const checkout = useStore((s) => s.checkout);
  const openProduct = useUi((s) => s.openProduct);

  const [lines, setLines] = useState<CartLine[]>([]);
  const [manualCode, setManualCode] = useState('');
  const [scanError, setScanError] = useState<string | null>(null);
  const [lastScan, setLastScan] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  const [customerId, setCustomerId] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('PAID_CASH');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [note, setNote] = useState('');

  const [issuedInvoiceId, setIssuedInvoiceId] = useState<string | null>(null);
  const invoices = useStore((s) => s.invoices);
  const issuedInvoice = invoices.find((i) => i.id === issuedInvoiceId) ?? null;

  const scanBoxRef = useRef<HTMLInputElement>(null);

  /* ---------------- cart operations ---------------- */

  const addToCart = useCallback(
    (brandId: string, saleType: SaleType) => {
      const brand = brands.find((b) => b.id === brandId);
      if (!brand) return;
      const unitPrice = saleType === 'BOX' ? brand.boxSellPrice : brand.packetSellPrice;
      const unitCost = saleType === 'BOX' ? brand.boxBuyPrice : brand.packetBuyPrice;

      setLines((prev) => {
        const existing = prev.find((l) => l.brandId === brandId && l.saleType === saleType);
        if (existing) {
          return prev.map((l) => (l.id === existing.id ? { ...l, qty: l.qty + 1 } : l));
        }
        return [
          ...prev,
          { id: newId('line'), brandId, saleType, qty: 1, unitPrice, unitCost },
        ];
      });
      setScanError(null);
    },
    [brands],
  );

  const handleScan = useCallback(
    (event: BarcodeScanEvent) => {
      const { match, duplicates } = resolveBarcode(event.code, brands);
      if (!match) {
        setScanError(`بارکد «${event.code}» برای هیچ برندی ثبت نشده است.`);
        setLastScan(null);
        return;
      }
      if (duplicates.length > 0) {
        setScanError(
          `بارکد «${event.code}» تکراری است و به «${match.brand.name}» نسبت داده شد.`,
        );
      } else {
        setScanError(null);
      }
      setLastScan(`${match.brand.name} — ${SALE_TYPES[match.saleType].short}`);
      addToCart(match.brand.id, match.saleType);
    },
    [brands, addToCart],
  );

  /* USB HID scanner: works anywhere except inside a text field. */
  useBarcodeScanner(handleScan, !cameraOpen);

  /* Dedicated scan box: Enter submits, camera opens on Alt+C. */
  const submitManualCode = () => {
    const code = manualCode.trim();
    if (!code) return;
    handleScan({ code, source: 'manual' });
    setManualCode('');
    scanBoxRef.current?.focus();
  };

  useEffect(() => {
    scanBoxRef.current?.focus();
  }, []);

  /* ---------------- derived totals ---------------- */

  const totals = useMemo(() => {
    const gross = lines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
    const discount = Math.min(Math.max(0, discountAmount), gross);
    const totalPayable = gross - discount;
    const profit = lines.reduce((sum, l) => sum + l.qty * (l.unitPrice - l.unitCost), 0) - discount;
    return { gross, discount, totalPayable, profit };
  }, [lines, discountAmount]);

  const stockWarnings = useMemo(() => {
    const demand = new Map<string, number>();
    for (const line of lines) {
      const brand = brands.find((b) => b.id === line.brandId);
      if (!brand) continue;
      const packets =
        line.saleType === 'BOX' ? line.qty * Math.max(1, brand.packetsPerBox) : line.qty;
      demand.set(brand.id, (demand.get(brand.id) ?? 0) + packets);
    }
    const warnings: string[] = [];
    for (const [brandId, needed] of demand) {
      const brand = brands.find((b) => b.id === brandId);
      if (!brand) continue;
      const have = availablePackets(brand);
      if (needed > have) warnings.push(`${brand.name}: نیاز ${needed}، موجود ${have} پاکت`);
    }
    return warnings;
  }, [lines, brands]);

  /* ---------------- actions ---------------- */

  const setQty = (lineId: string, qty: number) =>
    setLines((prev) =>
      prev.map((l) => (l.id === lineId ? { ...l, qty: Math.max(1, Math.min(10000, qty)) } : l)),
    );

  const removeLine = (lineId: string) => setLines((prev) => prev.filter((l) => l.id !== lineId));
  const clearCart = () => {
    setLines([]);
    setDiscountAmount(0);
    setPaidAmount(0);
    setNote('');
    setScanError(null);
    setLastScan(null);
  };

  const handleCheckout = () => {
    if (lines.length === 0) return;
    if (stockWarnings.length > 0) return;

    if ((paymentStatus === 'CREDIT_DEBT' || paymentStatus === 'PARTIAL') && !customerId) {
      useUi.getState().notify('برای فروش نسیه یا اقساطی، انتخاب مشتری الزامی است.', 'error');
      return;
    }
    if (paymentStatus === 'PARTIAL') {
      if (paidAmount < 0) {
        useUi.getState().notify('مبلغ پرداخت نقدی نمی‌تواند منفی باشد.', 'error');
        return;
      }
      if (paidAmount > totals.totalPayable) {
        useUi.getState().notify('مبلغ پرداخت نقدی نمی‌تواند بیشتر از کل فاکتور باشد.', 'error');
        return;
      }
    }

    const result = checkout({
      lines,
      customerId: customerId || null,
      paymentStatus,
      discountAmount: totals.discount,
      paidAmount,
      note,
    });
    if (!result.ok) {
      useUi.getState().notify(result.error ?? 'خطا در صدور فاکتور.', 'error');
      return;
    }
    if (result.invoice) setIssuedInvoiceId(result.invoice.id);
    clearCart();
    useUi.getState().notify(`فاکتور شماره ${faNum(result.invoice!.invoiceNumber)} صادر شد.`);
  };

  return (
    <div className="space-y-4">
      {/* Scan bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="pos-scan"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300"
            >
              <ScanLine size={14} />
              اسکن بارکد باکس یا پاکت (دستگاه USB یا تایپ دستی)
            </label>
            <input
              id="pos-scan"
              ref={scanBoxRef}
              dir="ltr"
              inputMode="numeric"
              autoComplete="off"
              value={manualCode}
              onChange={(event) => setManualCode(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  submitManualCode();
                }
              }}
              placeholder="6261234500011"
              className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-left font-mono text-sm tracking-widest text-slate-900 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setCameraOpen(true)}>
              <Camera size={15} />
              اسکن با دوربین
            </Button>
            {lines.length > 0 ? (
              <Button variant="ghost" onClick={clearCart}>
                <Trash2 size={15} />
                خالی کردن سبد
              </Button>
            ) : null}
          </div>
        </div>

        {lastScan ? (
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400">
            <ScanLine size={13} />
            آخرین اسکن: {lastScan}
          </p>
        ) : null}
        {scanError ? (
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-rose-500">
            <AlertTriangle size={13} />
            {scanError}
          </p>
        ) : null}
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Cart */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-2">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <ShoppingCart size={15} />
              سبد خرید ({faNum(lines.length)} قلم)
            </h2>
            {lines.length > 0 ? (
              <span className="text-[11px] text-slate-500">
                جمع: <b>{toman(totals.gross)}</b>
              </span>
            ) : null}
          </div>

          {lines.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={ScanLine}
                title="سبد خرید خالی است"
                description={
                  brands.length > 0
                    ? 'بارکد باکس یا پاکت را اسکن کنید یا از فهرست برندها انتخاب کنید تا به فاکتور اضافه شود.'
                    : 'برای شروع فروش، ابتدا اولین محصول را به کاتالوگ اضافه کنید.'
                }
                action={
                  brands.length === 0 ? (
                    <Button size="sm" onClick={() => openProduct()}>
                      افزودن اولین محصول
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {lines.map((line) => {
                const brand = brands.find((b) => b.id === line.brandId);
                if (!brand) return null;
                return (
                  <li
                    key={line.id}
                    className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                        {brand.name}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {SALE_TYPES[line.saleType].label} • {toman(line.unitPrice)} واحد
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="کاهش تعداد"
                        onClick={() => setQty(line.id, line.qty - 1)}
                        className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Minus size={13} />
                      </button>
                      <input
                        dir="ltr"
                        inputMode="numeric"
                        aria-label="تعداد"
                        value={line.qty}
                        onChange={(event) => setQty(line.id, safeInt(event.target.value, 1, 10000))}
                        className="h-8 w-16 rounded-lg border border-slate-200 bg-slate-50 text-center text-xs font-bold text-slate-900 outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        aria-label="افزایش تعداد"
                        onClick={() => setQty(line.id, line.qty + 1)}
                        className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Plus size={13} />
                      </button>
                    </div>

                    <div className="w-28 text-left text-xs font-bold text-slate-900 dark:text-slate-100">
                      {toman(line.qty * line.unitPrice)}
                    </div>

                    <button
                      type="button"
                      aria-label="حذف قلم"
                      onClick={() => removeLine(line.id)}
                      className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <X size={15} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Manual add list */}
          <div className="border-t border-slate-200 p-4 dark:border-slate-800">
            <p className="mb-2 text-[11px] font-bold text-slate-500 dark:text-slate-400">
              افزودن دستی (بدون بارکد)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {brands.map((brand) => {
                const metrics = getBrandMetrics(brand);
                const out = metrics.remainingTotalPackets <= 0;
                return (
                  <span key={brand.id} className="inline-flex gap-1">
                    <button
                      type="button"
                      disabled={out}
                      onClick={() => addToCart(brand.id, 'BOX')}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition hover:border-amber-400 hover:text-amber-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      title={out ? 'موجودی تمام شده' : `${brand.name} — باکس`}
                    >
                      {brand.name} · باکس
                    </button>
                    <button
                      type="button"
                      disabled={out}
                      onClick={() => addToCart(brand.id, 'PACK')}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition hover:border-emerald-400 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      title={out ? 'موجودی تمام شده' : `${brand.name} — پاکت`}
                    >
                      {brand.name} · پاکت
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
        </section>

        {/* Checkout panel */}
        <section className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-slate-100">
            تسویه فاکتور
          </h2>

          {/* Customer */}
          <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
            مشتری (اختیاری)
          </label>
          <select
            value={customerId}
            onChange={(event) => {
              const next = event.target.value;
              setCustomerId(next);
              if (!next && (paymentStatus === 'CREDIT_DEBT' || paymentStatus === 'PARTIAL')) {
                setPaymentStatus('PAID_CASH');
              }
            }}
            className="mb-3 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="">مشتری گذری (بدون ثبت)</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.shopName || customer.fullName}
              </option>
            ))}
          </select>

          {/* Payment status */}
          <p className="mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            نحوه پرداخت
          </p>
          <div className="mb-3 grid grid-cols-2 gap-1.5">
            {PAYMENT_STATUS_KEYS.map((key) => {
              const meta = PAYMENT_STATUSES[key];
              const active = paymentStatus === key;
              const needsCustomer = (key === 'CREDIT_DEBT' || key === 'PARTIAL') && !customerId;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={needsCustomer}
                  title={needsCustomer ? 'ابتدا مشتری را انتخاب کنید' : meta.label}
                  onClick={() => setPaymentStatus(key)}
                  className={`rounded-xl border px-2 py-2 text-[11px] font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    active
                      ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>

          <NumberInput
            label="تخفیف (تومان)"
            value={discountAmount}
            onChange={setDiscountAmount}
            step={10000}
            quickAdds={[0, 10000, 50000]}
          />

          {paymentStatus === 'PARTIAL' ? (
            <div className="mt-3">
              <NumberInput
                label="مبلغ پرداخت‌شده نقداً"
                value={paidAmount}
                onChange={setPaidAmount}
                step={10000}
                hint={`باقی‌مانده: ${toman(Math.max(0, totals.totalPayable - paidAmount))}`}
              />
            </div>
          ) : null}

          <label className="mb-1.5 mt-3 block text-xs font-medium text-slate-600 dark:text-slate-300">
            توضیح (اختیاری)
          </label>
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="مثلاً: فروش عمده"
            className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />

          {/* Totals */}
          <dl className="mt-4 space-y-1.5 border-t border-dashed border-slate-200 pt-3 text-xs dark:border-slate-700">
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <dt>جمع کل</dt>
              <dd>{toman(totals.gross)}</dd>
            </div>
            {totals.discount > 0 ? (
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <dt>تخفیف</dt>
                <dd>-{toman(totals.discount)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between text-sm font-extrabold text-slate-900 dark:text-slate-100">
              <dt>قابل پرداخت</dt>
              <dd>{toman(totals.totalPayable)}</dd>
            </div>
            <div
              className={`flex justify-between font-bold ${
                totals.profit >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-500'
              }`}
            >
              <dt>سود تخمینی فاکتور</dt>
              <dd>{toman(totals.profit)}</dd>
            </div>
          </dl>

          {stockWarnings.length > 0 ? (
            <ul className="mt-3 space-y-1 rounded-xl bg-rose-500/10 p-2.5 text-[11px] text-rose-600 dark:text-rose-400">
              {stockWarnings.map((warning) => (
                <li key={warning} className="flex items-start gap-1.5">
                  <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                  {warning}
                </li>
              ))}
            </ul>
          ) : null}

          <Button
            className="mt-4 w-full"
            size="md"
            disabled={lines.length === 0 || stockWarnings.length > 0}
            onClick={handleCheckout}
          >
            صدور فاکتور و ثبت فروش
          </Button>
          <p className="mt-2 text-center text-[10px] leading-4 text-slate-400">
            با ثبت فاکتور، موجودی انبار برندها به‌صورت خودکار کاهش می‌یابد.
          </p>
        </section>
      </div>

      {cameraOpen ? (
        <CameraScannerModal
          onClose={() => setCameraOpen(false)}
          onScan={(code) => handleScan({ code, source: 'camera' })}
        />
      ) : null}

      {issuedInvoice ? (
        <ReceiptView invoice={issuedInvoice} onClose={() => setIssuedInvoiceId(null)} />
      ) : null}
    </div>
  );
}
