import { useStore } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { ProductFormModal } from './ProductFormModal';
import { TransactionModal } from './TransactionModal';
import { LoginModal } from './LoginModal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useAuth } from '../../lib/auth';
import { buildBackup } from '../../lib/backup';
import { downloadJson } from '../../lib/format';
import { todayJalali } from '../../lib/persianDate';

export function ModalHost() {
  const modal = useUi((s) => s.modal);
  const closeModal = useUi((s) => s.closeModal);
  const notify = useUi((s) => s.notify);

  const brands = useStore((s) => s.brands);
  const customers = useStore((s) => s.customers);
  const invoices = useStore((s) => s.invoices);
  const invoiceSeq = useStore((s) => s.invoiceSeq);
  const deleteBrand = useStore((s) => s.deleteBrand);
  const deleteTransaction = useStore((s) => s.deleteTransaction);
  const logout = useAuth((s) => s.logout);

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

  if (modal.kind === 'logoutConfirm') {
    const hasLocalData =
      brands.length > 0 || customers.length > 0 || invoices.length > 0;
    return (
      <ConfirmDialog
        open
        onClose={closeModal}
        title="تأیید خروج از حساب"
        description={
          hasLocalData
            ? 'اطلاعات ذخیره‌نشده روی سرور از بین می‌رود، ادامه می‌دهید؟ پیش از خروج می‌توانید پشتیبان JSON دریافت کنید.'
            : 'آیا می‌خواهید از حساب جاری خارج شوید؟'
        }
        confirmLabel={hasLocalData ? 'دریافت پشتیبان و خروج' : 'خروج'}
        cancelLabel="انصراف"
        onConfirm={() => {
          if (hasLocalData) {
            const payload = buildBackup(brands, customers, invoices, invoiceSeq);
            downloadJson(`sigar-backup-${todayJalali().replace(/\//g, '-')}.json`, payload);
          }
          closeModal();
          window.setTimeout(() => logout(), 100);
        }}
      />
    );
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

  return null;
}
