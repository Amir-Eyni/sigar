import { create } from 'zustand';
import type { TxType } from '../types';

export type ModalState =
  | { kind: 'none' }
  | { kind: 'product'; brandId?: string }
  | { kind: 'transaction'; brandId: string; type: TxType }
  | { kind: 'deleteBrand'; brandId: string }
  | { kind: 'deleteTx'; brandId: string; txId: string }
  | { kind: 'login' }
  | { kind: 'logoutConfirm' };

export interface Toast {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface UiStore {
  modal: ModalState;
  mobileNavOpen: boolean;
  toasts: Toast[];

  openProduct: (brandId?: string) => void;
  openTransaction: (brandId: string, type: TxType) => void;
  confirmDeleteBrand: (brandId: string) => void;
  confirmDeleteTx: (brandId: string, txId: string) => void;
  openLogin: () => void;
  closeModal: () => void;

  setMobileNav: (open: boolean) => void;

  notify: (message: string, tone?: Toast['tone']) => void;
  dismissToast: (id: number) => void;
  openLogoutConfirm: () => void;
}

let toastId = 0;

export const useUi = create<UiStore>((set) => ({
  modal: { kind: 'none' },
  mobileNavOpen: false,
  toasts: [],

  openProduct: (brandId) => set({ modal: { kind: 'product', brandId } }),
  openTransaction: (brandId, type) =>
    set({ modal: { kind: 'transaction', brandId, type } }),
  confirmDeleteBrand: (brandId) => set({ modal: { kind: 'deleteBrand', brandId } }),
  confirmDeleteTx: (brandId, txId) => set({ modal: { kind: 'deleteTx', brandId, txId } }),
  openLogin: () => set({ modal: { kind: 'login' } }),
  openLogoutConfirm: () => set({ modal: { kind: 'logoutConfirm' } }),
  closeModal: () => set({ modal: { kind: 'none' } }),

  setMobileNav: (open) => set({ mobileNavOpen: open }),

  notify: (message, tone = 'success') =>
    set((s) => {
      const id = ++toastId;
      const toasts = [...s.toasts, { id, message, tone }].slice(-3);
      return { toasts };
    }),

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
