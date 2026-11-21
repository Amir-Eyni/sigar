import { List, PlusCircle } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useUi } from '../../store/useUi';
import { getBrandMetrics } from '../../lib/calculations';
import { SummaryKpiCards } from './SummaryKpiCards';
import { CigaretteCard } from './CigaretteCard';
import { InventoryTable } from './InventoryTable';
import { EmptyState } from '../ui/EmptyState';
import { Button } from '../ui/Button';

export function StorefrontView({ mode }: { mode: 'grid' | 'table' }) {
  const brands = useStore((s) => s.brands);
  const setView = useStore((s) => s.setView);
  const openProduct = useUi((s) => s.openProduct);
  const openTransaction = useUi((s) => s.openTransaction);

  return (
    <div className="space-y-5">
      <SummaryKpiCards brands={brands} />

      {mode === 'grid' ? (
        <section>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                ویترین برندها
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {brands.length === 0
                  ? 'هنوز برندی ثبت نشده است.'
                  : 'سود و موجودی هر برند به‌صورت لحظه‌ای محاسبه می‌شود.'}
              </p>
            </div>
            <div className="flex gap-1.5">
              <Button size="sm" variant="outline" onClick={() => setView({ name: 'overview_table' })}>
                <List size={14} />
                نمای جدولی
              </Button>
              <Button size="sm" onClick={() => openProduct()}>
                <PlusCircle size={14} />
                افزودن سیگار
              </Button>
            </div>
          </div>

          {brands.length === 0 ? (
            <EmptyState
              icon={PlusCircle}
              title="کاتالوگ برندها خالی است"
              description="با افزودن اولین برند، موجودی، سود هر باکس و پاکت و داشبورد اختصاصی آن ساخته می‌شود."
              action={
                <Button size="sm" onClick={() => openProduct()}>
                  <PlusCircle size={14} />
                  افزودن سیگار جدید
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {brands.map((brand) => (
                <CigaretteCard
                  key={brand.id}
                  brand={brand}
                  metrics={getBrandMetrics(brand)}
                  onOpen={() => setView({ name: 'brand', brandId: brand.id })}
                  onSellBox={() => openTransaction(brand.id, 'box_sale')}
                  onSellPack={() => openTransaction(brand.id, 'pack_sale')}
                  onCharge={() => openTransaction(brand.id, 'box_buy')}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <InventoryTable brands={brands} />
      )}
    </div>
  );
}
