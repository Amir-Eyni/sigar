import { useRef, useState } from 'react';
import type { RefObject } from 'react';
import { useReactToPrint } from 'react-to-print';
import html2canvas from 'html2canvas';
import { Share2, Printer, X } from 'lucide-react';
import type { Invoice } from '../../types';
import { PAYMENT_STATUSES } from '../../lib/constants';
import { faDigits, faNum, toman } from '../../lib/format';
import { Button } from '../ui/Button';

interface Props {
  invoice: Invoice;
  onClose: () => void;
  /** 80 mm thermal paper is ~302 px wide at 96 DPI. */
  paperWidthPx?: number;
}

/**
 * MOD_202 — 80 mm thermal receipt (فاکتور حرارتی).
 *
 * The hidden `receiptRef` block is rendered at exactly 80 mm width and is
 * what gets printed / captured to an image for WhatsApp or Telegram.
 */
export function ReceiptView({ invoice, onClose, paperWidthPx = 302 }: Props) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  const statusMeta = PAYMENT_STATUSES[invoice.paymentStatus];

  const handlePrint = useReactToPrint({
    contentRef: receiptRef,
    documentTitle: `facture-${invoice.invoiceNumber}`,
    pageStyle: `
      @page { size: 80mm auto; margin: 0; }
      @media print {
        html, body { margin: 0; padding: 0; background: #fff; }
        body * { visibility: hidden; }
        #sigar-receipt, #sigar-receipt * { visibility: visible; }
        #sigar-receipt { position: absolute; inset-inline-start: 0; top: 0; }
      }
    `,
  });

  const shareImage = async () => {
    const node = receiptRef.current;
    if (!node) return;
    setSharing(true);
    setShareError(null);
    try {
      const canvas = await html2canvas(node, {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true,
      });
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png'),
      );
      if (!blob) throw new Error('خطا در ساخت تصویر فاکتور');

      const file = new File([blob], `invoice-${invoice.invoiceNumber}.png`, {
        type: 'image/png',
      });

      const nav = navigator as Navigator & {
        canShare?: (data: { files: File[] }) => boolean;
        share?: (data: ShareData) => Promise<void>;
      };

      if (nav.share && nav.canShare?.({ files: [file] })) {
        await nav.share({
          files: [file],
          title: `فاکتور شماره ${faNum(invoice.invoiceNumber)}`,
          text: `فاکتور خرید سیگار — شماره ${faNum(invoice.invoiceNumber)}`,
        });
      } else {
        // Desktop / unsupported browsers: save the image instead.
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-${invoice.invoiceNumber}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        setShareError('اشتراک‌گذاری مستقیم در این مرورگر پشتیبانی نمی‌شود؛ تصویر دانلود شد.');
      }
    } catch (error) {
      setShareError(error instanceof Error ? error.message : 'اشتراک‌گذاری ناموفق بود.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md" role="dialog" aria-modal="true" aria-label="پیش‌نمایش فاکتور">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-100">
            فاکتور شماره {faNum(invoice.invoiceNumber)}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="grid h-8 w-8 place-items-center rounded-lg text-slate-300 transition hover:bg-slate-800"
          >
            <X size={16} />
          </button>
        </div>

        {/* Visible on-screen preview (scrollable) */}
        <div className="overflow-x-auto rounded-xl bg-slate-200 p-3 dark:bg-slate-800">
          <ReceiptPaper
            invoice={invoice}
            statusLabel={statusMeta.label}
            width={paperWidthPx}
            innerRef={receiptRef}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Button size="sm" onClick={() => handlePrint()}>
            <Printer size={14} />
            چاپ فاکتور
          </Button>
          <Button size="sm" variant="success" onClick={() => void shareImage()} disabled={sharing}>
            <Share2 size={14} />
            {sharing ? 'در حال ساخت تصویر…' : 'اشتراک‌گذاری تصویر'}
          </Button>
          <Button size="sm" variant="outline" onClick={onClose}>
            بستن
          </Button>
        </div>

        {shareError ? (
          <p className="mt-2 text-center text-[11px] text-amber-400">{shareError}</p>
        ) : null}
      </div>
    </div>
  );
}

/** The actual 80 mm paper strip — also the html2canvas/print target. */
function ReceiptPaper({
  invoice,
  statusLabel,
  width,
  innerRef,
}: {
  invoice: Invoice;
  statusLabel: string;
  width: number;
  innerRef: { current: HTMLDivElement | null };
}) {
  const discount = invoice.discountAmount;
  const gross = invoice.totalPayable + discount;

  return (
    <div
      id="sigar-receipt"
      ref={innerRef}
      dir="rtl"
      style={{ width, backgroundColor: '#ffffff', color: '#000000' }}
      className="mx-auto px-3 py-4 font-mono text-[11px] leading-5 !bg-white !text-black select-none"
    >
      <div className="text-center">
        <div className="text-sm font-bold">فروشگاه سیگار</div>
        <div className="text-[10px]">فاکتور فروش رسمی</div>
        <div className="my-1 border-t border-dashed border-black" />
      </div>

      <div className="flex justify-between">
        <span>شماره:</span>
        <span className="font-bold">{faDigits(invoice.invoiceNumber)}</span>
      </div>
      <div className="flex justify-between">
        <span>تاریخ:</span>
        <span>{faDigits(invoice.date)} — {faDigits(invoice.time)}</span>
      </div>
      {invoice.customerName ? (
        <div className="flex justify-between">
          <span>مشتری:</span>
          <span>{invoice.customerName}</span>
        </div>
      ) : null}
      <div className="flex justify-between">
        <span>پرداخت:</span>
        <span>{statusLabel}</span>
      </div>

      <div className="my-1 border-t border-dashed border-black" />

      <table className="w-full">
        <thead>
          <tr className="text-[10px]">
            <th className="text-right font-bold">کالا</th>
            <th className="text-center font-bold">تعداد</th>
            <th className="text-left font-bold">مبلغ</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item, index) => (
            <tr key={`${item.brandId}-${index}`}>
              <td className="text-right">
                {item.brandName}
                <div className="text-[9px]">
                  {item.saleType === 'BOX' ? 'باکس' : 'پاکت'} × {faDigits(item.qty)}
                </div>
              </td>
              <td className="text-center">{faDigits(item.qty)}</td>
              <td className="text-left">{faDigits(item.qty * item.unitPrice)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="my-1 border-t border-dashed border-black" />

      <div className="flex justify-between">
        <span>جمع کل:</span>
        <span>{faDigits(gross)}</span>
      </div>
      {discount > 0 ? (
        <div className="flex justify-between">
          <span>تخفیف:</span>
          <span>-{faDigits(discount)}</span>
        </div>
      ) : null}
      <div className="flex justify-between text-[13px] font-bold">
        <span>قابل پرداخت:</span>
        <span>{faDigits(invoice.totalPayable)}</span>
      </div>
      {invoice.paymentStatus === 'PARTIAL' ? (
        <div className="flex justify-between">
          <span>پرداخت‌شده:</span>
          <span>{faDigits(invoice.paidAmount)}</span>
        </div>
      ) : null}

      <div className="my-1 border-t border-dashed border-black" />
      <div className="text-center text-[9px]">
        <div className="mt-1">از خرید شما سپاسگزاریم</div>
        <div className="mt-1 tracking-widest">
          {'*'.repeat(6)} {faDigits(invoice.invoiceNumber)} {'*'.repeat(6)}
        </div>
      </div>
    </div>
  );
}
