import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { AlertTriangle, Camera, X } from 'lucide-react';
import { Button } from '../ui/Button';

interface Props {
  onScan: (code: string) => void;
  onClose: () => void;
}

const CONTAINER_ID = 'sigar-camera-scanner';

/**
 * MOD_201 — camera-based barcode scanning for mobile sellers.
 *
 * Uses html5-qrcode restricted to 1D retail symbologies (EAN-13/8, UPC,
 * Code-128 …) so a phone can read the same carton codes as the USB gun.
 * The modal stops the camera and releases the element on every exit path.
 */
export function CameraScannerModal({ onScan, onClose }: Props) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(true);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    let cancelled = false;

    const start = async () => {
      // The container must exist in the DOM before the scanner is created.
      await new Promise((resolve) => requestAnimationFrame(resolve));
      if (cancelled) return;

      const scanner = new Html5Qrcode(CONTAINER_ID, {
        verbose: false,
        formatsToSupport: [
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.ITF,
        ],
      });
      scannerRef.current = scanner;

      try {
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 120 } },
          (decodedText) => {
            onScanRef.current(decodedText.trim());
            void stopAndClose();
          },
          () => {
            /* frame without a code: ignore */
          },
        );
        if (cancelled) {
          try {
            await scanner.stop();
          } catch {}
          try {
            scanner.clear();
          } catch {}
          return;
        }
        setStarting(false);
      } catch (exception) {
        if (cancelled) return;
        setStarting(false);
        setError(
          exception instanceof Error
            ? exception.message
            : 'دسترسی به دوربین ممکن نشد (مجوز دوربین را بررسی کنید).',
        );
      }
    };

    const stopAndClose = async () => {
      try {
        await scannerRef.current?.stop();
      } catch {
        /* already stopped */
      }
      try {
        scannerRef.current?.clear();
      } catch {
        /* element already gone */
      }
      scannerRef.current = null;
      if (!cancelled) onClose();
    };

    void start();

    return () => {
      cancelled = true;
      const scanner = scannerRef.current;
      scannerRef.current = null;
      if (scanner) {
        void scanner
          .stop()
          .catch(() => undefined)
          .then(() => {
            try {
              scanner.clear();
            } catch {
              /* element already gone */
            }
          });
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        role="dialog"
        aria-modal="true"
        aria-label="اسکن بارکد با دوربین"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <Camera size={15} />
            اسکن بارکد با دوربین
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-4">
          <div
            id={CONTAINER_ID}
            className="min-h-[180px] overflow-hidden rounded-xl bg-slate-950 [&_video]:!w-full"
          />

          {starting && !error ? (
            <p className="mt-3 text-center text-[11px] text-slate-500 dark:text-slate-400">
              در حال روشن کردن دوربین…
            </p>
          ) : null}

          {error ? (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-rose-500/10 px-3 py-2 text-[11px] text-rose-600 dark:text-rose-400">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : (
            <p className="mt-3 text-center text-[11px] leading-5 text-slate-500 dark:text-slate-400">
              بارکد باکس یا پاکت را مقابل دوربین بگیرید. بارکد باید در کادر شناور قرار گیرد.
            </p>
          )}

          <div className="mt-3 flex justify-center">
            <Button variant="outline" size="sm" onClick={onClose}>
              انصراف
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
