import { useEffect } from 'react';
import { StorefrontView } from './components/storefront/StorefrontView';
import { BrandDetailView } from './components/brand-dashboard/BrandDetailView';
import { AdminAnalytics } from './components/admin/AdminAnalytics';
import { BulkPriceEditor } from './components/admin/BulkPriceEditor';
import { GlobalLedger } from './components/admin/GlobalLedger';
import { BackupRestore } from './components/admin/BackupRestore';
import { PosView } from './components/pos/PosView';
import { CustomersView } from './components/customers/CustomersView';
import { InvoicesView } from './components/invoices/InvoicesView';
import { WarehousesView } from './components/warehouses/WarehousesView';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { ToastHost } from './components/ui/ToastHost';
import { ModalHost } from './components/modals/ModalHost';
import { AuthScreen } from './components/auth/AuthScreen';
import { useStore, hydrateStore } from './store/useStore';
import { useAuth } from './lib/auth';

export default function App() {
  const view = useStore((s) => s.view);
  const theme = useStore((s) => s.theme);
  const userRole = useStore((s) => s.userRole);
  const collapsed = useStore((s) => s.sidebarCollapsed);
  const isAuthenticated = useAuth((s) => s.isAuthenticated);

  useEffect(() => {
    void hydrateStore().then(() => {
      void useAuth.getState().checkAuth().then(() => {
        void useStore.getState().syncWithBackend?.();
      });
    });
  }, []);

  useEffect(() => {
    if (view.name === 'telegram' || view.name === 'roadmap') {
      useStore.getState().setView({ name: 'overview_grid' });
      return;
    }
    if (userRole === 'WAREHOUSE') {
      const restricted = ['pos', 'customers', 'invoices', 'analytics', 'backup'];
      if (restricted.includes(view.name)) {
        useStore.getState().setView({ name: 'overview_grid' });
      }
    } else if (userRole === 'CASHIER') {
      const restricted = ['analytics', 'backup', 'warehouses'];
      if (restricted.includes(view.name)) {
        useStore.getState().setView({ name: 'overview_grid' });
      }
    }
  }, [userRole, view.name]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const renderView = () => {
    switch (view.name) {
      case 'overview_grid':
        return <StorefrontView mode="grid" />;
      case 'overview_table':
        return <StorefrontView mode="table" />;
      case 'brand':
        return view.brandId ? (
          <BrandDetailView brandId={view.brandId} />
        ) : (
          <StorefrontView mode="grid" />
        );
      case 'pos':
        return <PosView />;
      case 'customers':
        return <CustomersView />;
      case 'invoices':
        return <InvoicesView />;
      case 'analytics':
        return <AdminAnalytics />;
      case 'warehouses':
        return <WarehousesView />;
      case 'bulk_edit':
        return <BulkPriceEditor />;
      case 'all_transactions':
        return <GlobalLedger />;
      case 'backup':
        return <BackupRestore />;
      default:
        return <StorefrontView mode="grid" />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
      {isAuthenticated ? (
        <>
          <Sidebar />
          <div className={`transition-all duration-200 ${collapsed ? 'lg:mr-20' : 'lg:mr-72'}`}>
            <Header />
            <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
              {renderView()}
            </main>
          </div>
        </>
      ) : (
        <AuthScreen />
      )}
      <ModalHost />
      <ToastHost />
    </div>
  );
}
