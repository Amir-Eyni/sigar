import type { Transaction } from '../types';

/** Small helper so ids are always unique even on older browsers. */
export function newId(prefix = 'id'): string {
  const cryptoObj = globalThis.crypto as Crypto | undefined;
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return `${prefix}_${cryptoObj.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function newTransaction(input: Omit<Transaction, 'id'>): Transaction {
  return { ...input, id: newId('tx') };
}
