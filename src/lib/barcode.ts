import type { Brand, SaleType } from '../types';
import { enDigits } from './format';

export interface BarcodeMatch {
  brand: Brand;
  saleType: SaleType;
}

/**
 * Resolves a scanned EAN-13 code against the dual-barcode catalog
 * (MOD_201): the outer-carton code maps to a BOX sale, the single-pack
 * code to a PACK sale.
 *
 * Automatically normalizes Persian/Arabic digits to ASCII digits so scans
 * work reliably even when the host system's keyboard layout is set to Persian.
 *
 * When several brands share the same code the scan is ambiguous — the first
 * brand registered wins and the other names are returned in `duplicates`.
 */
export function resolveBarcode(
  code: string,
  brands: Brand[],
): { match: BarcodeMatch | null; duplicates: string[] } {
  const trimmed = enDigits(code.trim());
  if (!trimmed) return { match: null, duplicates: [] };

  let match: BarcodeMatch | null = null;
  const duplicates: string[] = [];

  for (const brand of brands) {
    const boxCode = brand.barcodeBox ? enDigits(brand.barcodeBox.trim()) : '';
    const packCode = brand.barcodePack ? enDigits(brand.barcodePack.trim()) : '';

    const hit: SaleType | null =
      boxCode && boxCode === trimmed
        ? 'BOX'
        : packCode && packCode === trimmed
          ? 'PACK'
          : null;
    if (!hit) continue;
    if (!match) match = { brand, saleType: hit };
    else duplicates.push(brand.name);
  }

  return { match, duplicates };
}
