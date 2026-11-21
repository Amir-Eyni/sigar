import { useMemo } from 'react';
import {
  Archive,
  BarChart3,
  ChevronsLeft,
  ChevronsRight,
  Cigarette,
  History,
  Home,
  List,
  Moon,
  Pencil,
  PlusCircle,
  ReceiptText,
  RotateCcw,
  ScanLine,
  Sun,
  Users,
  Warehouse as WarehouseIcon,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { getPortfolioMetrics } from '../../lib/calculations';
import { compactToman, faNum } from '../../lib/format';
import type { ViewName } from '../../types';

export type UserRole = 'ADMIN' | 'CASHIER' | 'WAREHOUSE';

interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  view?: ViewName;
  action?: 'add';
  roles?: UserRole[];
}

const MAIN_ITEMS: NavItem[] = [
  { id: 'overview_grid', label: 'ویترین اصلی', icon: Home, view: 'overview_grid', roles: ['ADMIN', 'CASHIER', 'WAREHOUSE'] },
  { id: 'overview_table', label: 'جدول کل موجودی انبار', icon: List, view: 'overview_table', roles: ['ADMIN', 'CASHIER', 'WAREHOUSE'] },
  { id: 'add_new_cigarette', label: '+ افزودن سیگار جدید', icon: PlusCircle, action: 'add', roles: ['ADMIN', 'WAREHOUSE'] },
  { id: 'pos', label: 'صندوق فروش (POS)', icon: ScanLine, view: 'pos', roles: ['ADMIN', 'CASHIER'] },
  { id: 'invoices', label: 'فاکتورها', icon: ReceiptText, view: 'invoices', roles: ['ADMIN', 'CASHIER'] },
  { id: 'customers', label: 'مشتریان و نسیه', icon: Users, view: 'customers', roles: ['ADMIN', 'CASHIER'] },
  { id: 'warehouses', label: 'انبارها و حواله', icon: WarehouseIcon, view: 'warehouses', roles: ['ADMIN', 'WAREHOUSE'] },
];

const ADMIN_ITEMS: NavItem[] = [
  { id: 'analytics', label: 'تحلیل مالی و هوش تجاری (BI)', icon: BarChart3, view: 'analytics', roles: ['ADMIN'] },
  { id: 'bulk_edit', label: 'ویرایش سریع قیمت‌ها', icon: Pencil, view: 'bulk_edit', roles: ['ADMIN'] },
  { id: 'all_transactions', label: 'دفتر کل تراکنش‌ها', icon: History, view: 'all_transactions', roles: ['ADMIN'] },
  { id: 'backup', label: 'پشتیبان‌گیری و بازیابی', icon: Archive, view: 'backup', roles: ['ADMIN'] },
];

export function Sidebar() {
  const brands = useStore((s) => s.brands);
  const view = useStore((s) => s.view);
  const setView = useStore((s) => s.setView);
  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const collapsed = useStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useStore((s) => s.toggleSidebar);
  const userRole = useStore((s) => s.userRole);
  const setUserRole = useStore((s) => s.setUserRole);

  const mobileNavOpen = useUi((s) => s.mobileNavOpen);
  const setMobileNav = useUi((s) => s.setMobileNav);
  const openProduct = useUi((s) => s.openProduct);
  const confirmReset = useUi((s) => s.confirmReset);

  const visibleMainItems = useMemo(
    () => MAIN_ITEMS.filter((item) => !item.roles || item.roles.includes(userRole)),
    [userRole],
  );
  const visibleAdminItems = useMemo(
    () => ADMIN_ITEMS.filter((item) => !item.roles || item.roles.includes(userRole)),
    [userRole],
  );

  const portfolio = useMemo(() => getPortfolioMetrics(brands), [brands]);

  const isActive = (item: NavItem) =>
    Boolean(item.view) && view.name === item.view;

  const handleItem = (item: NavItem) => {
    setMobileNav(false);
    if (item.action === 'add') {
      openProduct();
      return;
    }
    if (item.view) setView({ name: item.view });
  };

  return (
    <>
      {mobileNavOpen ? (
        <button
          type="button"
          aria-label="بستن منو"
          onClick={() => setMobileNav(false)}
          className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-sm lg:hidden"
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 right-0 z-40 flex w-72 flex-col border-l border-slate-200 bg-white transition-all duration-200 dark:border-slate-800 dark:bg-slate-900 ${
          collapsed ? 'lg:w-20' : 'lg:w-72'
        } ${mobileNavOpen ? 'translate-x-0' : 'translate-x-full'} lg:translate-x-0`}
        aria-label="سایدبار اصلی"
      >
        {/* Brand */}
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 px-4 dark:border-slate-800">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm">
            <Cigarette size={18} />
          </span>
          <div className={`min-w-0 flex-1 ${collapsed ? 'lg:hidden' : ''}`}>
            <p className="truncate text-sm font-extrabold text-slate-900 dark:text-slate-100" title="سامانه هوشمند حسابداری و انبارداری سیگار">
              سامانه هوشمند سیگار
            </p>
            <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
              حسابداری و انبارداری جامع
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileNav(false)}
            className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
            aria-label="بستن منو"
          >
            <X size={16} />
          </button>
        </div>

        {/* Role Switcher */}
        <div className={`border-b border-slate-200 px-3 py-2 dark:border-slate-800 ${collapsed ? 'lg:hidden' : ''}`}>
          <div className="mb-1.5 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
            <span>نقش کاربری:</span>
            <span className="font-bold text-amber-600 dark:text-amber-400">
              {userRole === 'ADMIN' ? 'مدیر سیستم' : userRole === 'CASHIER' ? 'صندوق‌دار' : 'انباردار'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(['ADMIN', 'CASHIER', 'WAREHOUSE'] as UserRole[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setUserRole(r)}
                className={`rounded-lg border py-1 text-[10px] font-bold transition ${
                  userRole === r
                    ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                {r === 'ADMIN' ? 'مدیر' : r === 'CASHIER' ? 'صندوق' : 'انبار'}
              </button>
            ))}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <div className="mb-5">
            <p
              className={`px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 ${
                collapsed ? 'lg:hidden' : ''
              }`}
            >
              صفحات اصلی
            </p>
            <ul className="space-y-1">
              {visibleMainItems.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleItem(item)}
                    title={item.label}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                      collapsed ? 'lg:justify-center lg:px-0' : ''
                    } ${
                      isActive(item)
                        ? 'bg-amber-500/10 font-bold text-amber-700 dark:text-amber-400'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <item.icon size={17} className="shrink-0" />
                    <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {visibleAdminItems.length > 0 ? (
            <div className="mb-5">
              <p
                className={`px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 ${
                  collapsed ? 'lg:hidden' : ''
                }`}
              >
                داشبورد ادمین (مدیریت کل)
              </p>
              <ul className="space-y-1">
                {visibleAdminItems.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleItem(item)}
                      title={item.label}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                        collapsed ? 'lg:justify-center lg:px-0' : ''
                      } ${
                        isActive(item)
                          ? 'bg-purple-500/10 font-bold text-purple-700 dark:text-purple-400'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <item.icon size={17} className="shrink-0" />
                      <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t border-slate-200 p-3 dark:border-slate-800">
          <div
            className={`rounded-xl bg-slate-100 p-3 dark:bg-slate-800/60 ${
              collapsed ? 'lg:hidden' : ''
            }`}
          >
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              موجودی کل / سود خالص کل
            </p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                {faNum(portfolio.remainingFullBoxes)} باکس
              </span>
              <span
                className={`text-[11px] font-bold ${
                  portfolio.netRealizedProfitOrLoss >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-500'
                }`}
              >
                {compactToman(portfolio.netRealizedProfitOrLoss)}
              </span>
            </div>
          </div>

          <div className={`mt-2 flex gap-1.5 ${collapsed ? 'lg:flex-col lg:items-center' : ''}`}>
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'حالت روشن' : 'حالت تاریک'}
              aria-label="تغییر تم"
              className="grid h-9 flex-1 place-items-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 lg:flex-none lg:w-9 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <button
              type="button"
              onClick={confirmReset}
              title="بازنشانی به داده‌های نمونه"
              aria-label="بازنشانی به داده‌های نمونه"
              className="grid h-9 flex-1 place-items-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 lg:flex-none lg:w-9 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <RotateCcw size={15} />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              title={collapsed ? 'باز کردن سایدبار' : 'جمع کردن سایدبار'}
              aria-label="جمع کردن سایدبار"
              className="hidden h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 lg:grid dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              {collapsed ? <ChevronsLeft size={15} /> : <ChevronsRight size={15} />}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
