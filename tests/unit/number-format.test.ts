import { describe, expect, it } from 'vitest';
import {
  formatGroupedInputNumber,
  parseGroupedInputNumber,
} from '../../src/lib/format';

describe('grouped numeric inputs', () => {
  it('formats integers with Persian digits and three-digit grouping', () => {
    expect(formatGroupedInputNumber(1234567)).toBe('۱٬۲۳۴٬۵۶۷');
  });

  it('parses ASCII or Persian digits with either grouping separator', () => {
    expect(parseGroupedInputNumber('1,234,567')).toBe(1234567);
    expect(parseGroupedInputNumber('۱٬۲۳۴٬۵۶۷')).toBe(1234567);
  });

  it('rejects decimals and unsafe integer values', () => {
    expect(parseGroupedInputNumber('12.5')).toBeNull();
    expect(parseGroupedInputNumber('9007199254740992')).toBeNull();
  });
});
