import { useStore } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { ProductFormModal } from './ProductFormModal';
import { TransactionModal } from './TransactionModal';
import { LoginModal } from './LoginModal';
import { ConfirmDialog } from '../ui/ConfirmDialog';

export function ModalHost() {
  const modal = useUi((s) => s.modal);
  const closeModal = useUi((s) => s.closeModal);
  const notify = useUi((s) => s.notify);

  const brands = useStore((s) => s.brands);
  const deleteBrand = useStore((s) => s.deleteBrand);
  const deleteTransaction = useStore((s) => s.deleteTransaction);
  const resetSample = useStore((s) => s.resetSample);

  if (modal.kind === 'none') return null;

  if (modal.kind === 'product') {
    const brand = modal.brandId ? brands.find((b) => b.id === modal.brandId) : undefined;
    return (
      <ProductFormModal
        key={brand?.id ?? 'new-brand'}
        brand={brand}
        onClose={closeModal}
      />
    );
  }

  if (modal.kind === 'transaction') {
    const brand = brands.find((b) => b.id === modal.brandId);
    if (!brand) {
      closeModal();
      return null;
    }
    return (
      <TransactionModal
        key={`${brand.id}-${modal.type}`}
        brand={brand}
        initialType={modal.type}
        onClose={closeModal}
      />
    );
  }

  if (modal.kind === 'login') {
    return <LoginModal isOpen onClose={closeModal} />;
  }

  if (modal.kind === 'deleteBrand') {
    const brand = brands.find((b) => b.id === modal.brandId);
    return (
      <ConfirmDialog
        open
        onClose={closeModal}
        title="حذف برند"
        description={`«${brand?.name ?? 'این برند'}» و کل تاریخچه تراکنش‌های آن حذف می‌شود. این عملیات قابل بازگشت نیست.`}
        confirmLabel="حذف کامل"
        onConfirm={() => {
          deleteBrand(modal.brandId);
          notify('برند حذف شد.', 'info');
          closeModal();
        }}
      />
    );
  }

  if (modal.kind === 'deleteTx') {
    const brand = brands.find((b) => b.id === modal.brandId);
    return (
      <ConfirmDialog
        open
        onClose={closeModal}
        title="حذف تراکنش"
        description={`این تراکنش حذف و موجودی «${brand?.name ?? ''}» به‌صورت خودکار به پیش از ثبت این معامله برمی‌گردد.`}
        confirmLabel="حذف و بازگشت موجودی"
        onConfirm={() => {
          deleteTransaction(modal.brandId, modal.txId);
          notify('تراکنش حذف و موجودی بازگردانده شد.');
          closeModal();
        }}
      />
    );
  }

  return (
    <ConfirmDialog
      open
      onClose={closeModal}
      title="بازنشانی به داده‌های نمونه"
      description="تمام برندها و تراکنش‌های فعلی حذف و داده‌های نمونه اولیه بازگردانی می‌شود. توصیه می‌شود ابتدا خروجی پشتیبان بگیرید."
      confirmLabel="بازنشانی"
      onConfirm={async () => {
        closeModal();
        try {
          await resetSample();
          notify('داده‌ها با موفقیت به نمونه اولیه بازنشانی شد.', 'success');
        } catch (err: any) {
          notify(err?.message || 'خطا در بازنشانی داده‌ها', 'error');
        }
      }}
    />
  );
}
