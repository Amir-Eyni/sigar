import { CalendarDays, Menu, Pencil, PlusCircle, ReceiptText, Wifi, WifiOff } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { useAuth } from '../../lib/auth';
import { VIEW_META } from '../../lib/constants';
import { faNum } from '../../lib/format';
import { formatJalali, todayJalali } from '../../lib/persianDate';
import { Button } from '../ui/Button';

export function Header() {
  const view = useStore((s) => s.view);
  const brands = useStore((s) => s.brands);
  const userRole = useStore((s) => s.userRole);
  const setMobileNav = useUi((s) => s.setMobileNav);
  const openProduct = useUi((s) => s.openProduct);
  const openTransaction = useUi((s) => s.openTransaction);
  const openLogin = useUi((s) => s.openLogin);
  const { isAuthenticated, user } = useAuth();

  const brand = view.name === 'brand' ? brands.find((b) => b.id === view.brandId) : undefined;
  const meta = VIEW_META[view.name] ?? VIEW_META.overview_grid;

  const title = brand ? brand.name : meta.title;
  const subtitle = brand
    ? `داشبورد اختصاصی • ${faNum(brand.packetsPerBox)} پاکت در هر باکس`
    : meta.subtitle;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-slate-50/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setMobileNav(true)}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="باز کردن منو"
        >
          <Menu size={17} />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-extrabold text-slate-900 sm:text-lg dark:text-slate-100">
            {title}
          </h1>
          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>

        <div className="hidden items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] text-slate-500 md:flex dark:border-slate-700 dark:text-slate-400">
          <CalendarDays size={13} />
          <span>امروز {formatJalali(todayJalali())}</span>
        </div>

        <button
          id="header-auth-btn"
          type="button"
          onClick={openLogin}
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition ${
            isAuthenticated
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400'
              : 'border-slate-200 bg-slate-100/80 text-slate-600 hover:bg-slate-200/80 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}
          title={isAuthenticated ? `آنلاین: ${user?.username} (${user?.role})` : 'حالت آفلاین (برای ورود آنلاین کلیک کنید)'}
        >
          {isAuthenticated ? <Wifi size={13} className="text-emerald-600 dark:text-emerald-400" /> : <WifiOff size={13} />}
          <span>{isAuthenticated ? user?.username : 'آفلاین'}</span>
        </button>

        <span
          className={`hidden rounded-xl px-2.5 py-1 text-[11px] font-bold sm:inline-block ${
            userRole === 'ADMIN'
              ? 'bg-purple-500/10 text-purple-700 dark:text-purple-400'
              : userRole === 'CASHIER'
                ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                : 'bg-blue-500/10 text-blue-700 dark:text-blue-400'
          }`}
        >
          {userRole === 'ADMIN' ? 'مدیر سیستم' : userRole === 'CASHIER' ? 'صندوق‌دار' : 'انباردار'}
        </span>

        {brand ? (
          <>
            <Button
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex"
              onClick={() => openProduct(brand.id)}
            >
              <Pencil size={14} />
              ویرایش برند
            </Button>
            <Button size="sm" onClick={() => openTransaction(brand.id, 'box_sale')}>
              <ReceiptText size={14} />
              ثبت تراکنش
            </Button>
          </>
        ) : (
          <Button size="sm" onClick={() => openProduct()}>
            <PlusCircle size={14} />
            <span className="hidden sm:inline">افزودن سیگار</span>
            <span className="sm:hidden">افزودن</span>
          </Button>
        )}
      </div>
    </header>
  );
}
