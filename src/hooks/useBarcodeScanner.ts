import { useEffect, useRef } from 'react';
import { enDigits } from '../lib/format';

/**
 * Global USB HID barcode scanner listener (Phase 2, Step 3).
 *
 * Shop scanners behave like a very fast keyboard: they type the digits and
 * finish with Enter. We buffer keystrokes, and when a burst arrives faster
 * than a human can type and ends with Enter, it is treated as a scan.
 *
 * - Keystroke gap > `MAX_GAP_MS` resets the buffer (normal typing never
 *   triggers a scan).
 * - Focus inside a text field is ignored so typing in inputs is unaffected;
 *   the POS scan box handles its own Enter separately.
 */

const MAX_GAP_MS = 80;
const MIN_LENGTH = 4;

export interface BarcodeScanEvent {
  code: string;
  source: 'usb' | 'manual' | 'camera';
}

export function useBarcodeScanner(
  onScan: (event: BarcodeScanEvent) => void,
  enabled = true,
): void {
  const handlerRef = useRef(onScan);
  handlerRef.current = onScan;

  useEffect(() => {
    if (!enabled) return;

    let buffer = '';
    let lastAt = 0;

    const isEditable = (target: EventTarget | null): boolean => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      return Boolean(
        el.tagName === 'INPUT' ||
        el.tagName === 'TEXTAREA' ||
        el.tagName === 'SELECT' ||
        el.isContentEditable ||
        el.closest?.('input, textarea, select, [contenteditable="true"]')
      );
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditable(event.target)) return;

      const now = Date.now();
      if (now - lastAt > MAX_GAP_MS) buffer = '';
      lastAt = now;

      if (event.key === 'Enter') {
        const code = buffer;
        buffer = '';
        if (code.length >= MIN_LENGTH) {
          event.preventDefault();
          handlerRef.current({ code, source: 'usb' });
        }
        return;
      }

      if (event.key.length === 1) {
        // Digits (ASCII, Persian, Arabic) and barcode characters
        if (/^[0-9A-Za-z\-۰-۹٠-٩]$/.test(event.key)) {
          buffer += enDigits(event.key);
        } else {
          buffer = '';
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}
