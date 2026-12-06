import React, { useEffect, useState, useMemo } from 'react';
import {
  Warehouse as WarehouseIcon,
  ArrowRightLeft,
  Plus,
  Boxes,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  RefreshCw,
  X,
  Pencil,
  Store,
  Truck,
  Trash2,
} from 'lucide-react';
import { warehousesApi, stockTransfersApi, brandsApi } from '../../api';
import { useAuth } from '../../lib/auth';
import { useUi } from '../../store/useUi';
import { faNum, toman } from '../../lib/format';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import type { Warehouse, StockTransfer, SaleType } from '../../types';
import * as XLSX from 'xlsx';

export function WarehousesView() {
  const { isAuthenticated } = useAuth();
  const notify = useUi((s) => s.notify);
  const openProduct = useUi((s) => s.openProduct);

  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [transfers, setTransfers] = useState<StockTransfer[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Transfer form state
  const [fromWhId, setFromWhId] = useState('');
  const [toWhId, setToWhId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [saleType, setSaleType] = useState<SaleType>('BOX');
  const [qty, setQty] = useState(1);
  const [transferNote, setTransferNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // New/Edit Warehouse Modal
  const [showWhModal, setShowWhModal] = useState(false);
  const [editingWh, setEditingWh] = useState<Warehouse | null>(null);
  const [whToDelete, setWhToDelete] = useState<Warehouse | null>(null);
  const [whName, setWhName] = useState('');
  const [whCode, setWhCode] = useState('');
  const [whLocation, setWhLocation] = useState('');
  const [whIsDefault, setWhIsDefault] = useState(false);

  const loadData = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const [whList, txList, bList] = await Promise.all([
        warehousesApi.getAll(),
        stockTransfersApi.getAll(),
        brandsApi.getAll(),
      ]);
      setWarehouses(whList);
      setTransfers(txList);
      setBrands(bList);

      if (whList.length >= 2 && !fromWhId) {
        const defaultWh = whList.find((w) => w.isDefault) || whList[0];
        const otherWh = whList.find((w) => w.id !== defaultWh.id) || whList[1];
        setFromWhId(defaultWh.id);
        setToWhId(otherWh.id);
      }
      if (bList.length > 0 && !brandId) {
        setBrandId(bList[0].id);
      }
    } catch (err: any) {
      notify(err.message || 'خطا در بارگذاری اطلاعات انبارها', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isAuthenticated]);

  // Selected source warehouse & brand stock
  const selectedSourceWh = useMemo(
    () => warehouses.find((w) => w.id === fromWhId),
    [warehouses, fromWhId],
  );
  const selectedBrand = useMemo(() => brands.find((b) => b.id === brandId), [brands, brandId]);

  const sourceStockPackets = useMemo(() => {
    if (!selectedSourceWh || !brandId) return 0;
    const entry = selectedSourceWh.brandsStock?.find((s) => s.brandId === brandId);
    return entry?.totalPackets || 0;
  }, [selectedSourceWh, brandId]);

  const sourceStockBoxes = useMemo(() => {
    if (!selectedBrand) return 0;
    const ppb = selectedBrand.packetsPerBox || 10;
    return Math.floor(sourceStockPackets / ppb);
  }, [sourceStockPackets, selectedBrand]);

  const sourceStockLoosePacks = useMemo(() => {
    if (!selectedBrand) return 0;
    const ppb = selectedBrand.packetsPerBox || 10;
    return sourceStockPackets % ppb;
  }, [sourceStockPackets, selectedBrand]);

  const requestedPackets = useMemo(() => {
    if (!selectedBrand) return 0;
    const ppb = selectedBrand.packetsPerBox || 10;
    return saleType === 'BOX' ? qty * ppb : qty;
  }, [qty, saleType, selectedBrand]);

  const hasEnoughStock = sourceStockPackets >= requestedPackets && requestedPackets > 0;

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fromWhId === toWhId) {
      notify('انبار مبدأ و مقصد نمی‌توانند یکسان باشند', 'error');
      return;
    }
    if (!hasEnoughStock) {
      notify('موجودی انبار مبدأ برای این انتقال کافی نیست', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await stockTransfersApi.create({
        fromWarehouseId: fromWhId,
        toWarehouseId: toWhId,
        brandId,
        saleType,
        qty: Number(qty),
        note: transferNote,
      });
      notify('حواله انتقال با موفقیت ثبت شد و موجودی به‌روزرسانی گردید', 'success');
      setTransferNote('');
      await loadData();
    } catch (err: any) {
      notify(err.message || 'خطا در ثبت حواله انتقال', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenWhModal = (wh?: Warehouse) => {
    if (wh) {
      setEditingWh(wh);
      setWhName(wh.name);
      setWhCode(wh.code);
      setWhLocation(wh.location || '');
      setWhIsDefault(wh.isDefault);
    } else {
      setEditingWh(null);
      setWhName('');
      setWhCode('');
      setWhLocation('');
      setWhIsDefault(false);
    }
    setShowWhModal(true);
  };

  const handleSaveWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingWh) {
        await warehousesApi.update(editingWh.id, {
          name: whName,
          code: whCode,
          location: whLocation,
          isDefault: whIsDefault,
        });
        notify('انبار با موفقیت ویرایش شد', 'success');
      } else {
        await warehousesApi.create({
          name: whName,
          code: whCode,
          location: whLocation,
          isDefault: whIsDefault,
        });
        notify('انبار جدید تعریف شد', 'success');
      }
      setShowWhModal(false);
      await loadData();
    } catch (err: any) {
      notify(err.message || 'خطا در ذخیره انبار', 'error');
    }
  };

  const handleExportTransfers = () => {
    if (transfers.length === 0) return;
    const rows = transfers.map((t) => ({
      'شماره حواله': t.transferNumber,
      'تاریخ شمسی': t.jalaliDate,
      ساعت: t.time,
      'انبار مبدأ': t.fromWarehouse?.name || t.fromWarehouseId,
      'انبار مقصد': t.toWarehouse?.name || t.toWarehouseId,
      'نام برند': t.brand?.name || t.brandId,
      'نوع واحد': t.saleType === 'BOX' ? 'باکس' : 'پاکت',
      تعداد: t.qty,
      'کل پاکت': t.totalPackets,
      'بهای تمام شده هر پاکت (تومان)': t.unitCostPerPacket,
      توضیحات: t.note || '-',
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Stock Transfers');
    XLSX.writeFile(wb, `Stock_Transfers_${Date.now()}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-black text-slate-900 sm:text-2xl dark:text-slate-100">
            مدیریت چند انبار و حواله انتقال کالا
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">
            موجودی تفکیک‌شده انبار مرکزی، ویترین فروشگاه و جابجایی کالا با حفظ بهای تمام‌شده FIFO
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>بروزرسانی</span>
          </Button>
          <Button size="sm" onClick={() => handleOpenWhModal()}>
            <Plus size={16} />
            <span>تعریف انبار جدید</span>
          </Button>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4 text-xs font-semibold text-amber-800 dark:text-amber-300">
          <AlertCircle size={18} className="shrink-0" />
          <span>
            سیستم در حال حاضر در حالت آفلاین است. برای دسترسی به مدیریت انبارها و حواله لحظه‌ای بین‌انباری، از منوی بالا وارد حساب کاربری آنلاین خود شوید.
          </span>
        </div>
      )}

      {/* Warehouse Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {warehouses.map((wh) => (
          <div
            key={wh.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                    {wh.code === 'SHOP' ? <Store size={20} /> : wh.code.startsWith('VAN') ? <Truck size={20} /> : <WarehouseIcon size={20} />}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {wh.name}
                    </h3>
                    <span className="font-mono text-[11px] text-slate-400">کد: {wh.code}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {wh.isDefault && (
                    <span className="rounded-lg bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      پیش‌فرض
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleOpenWhModal(wh)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                    title="ویرایش انبار"
                  >
                    <Pencil size={13} />
                  </button>
                  {!wh.isDefault && (
                    <button
                      type="button"
                      onClick={() => setWhToDelete(wh)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      title="حذف انبار"
                      aria-label="حذف انبار"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>

              {wh.location && (
                <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin size={13} />
                  <span>{wh.location}</span>
                </div>
              )}

              {/* Stats */}
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                <div>
                  <div className="text-[11px] text-slate-400">کل موجودی:</div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {faNum(wh.totalBoxes || 0)} باکس و {faNum(wh.totalPacks || 0)} پاکت
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">ارزش کل FIFO:</div>
                  <div className="text-xs font-bold text-rose-600 dark:text-rose-400">
                    {toman(wh.totalInventoryValue || 0)}
                  </div>
                </div>
              </div>

              {/* Brands Breakdown */}
              <div className="mt-3">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  موجودی به تفکیک سیگار:
                </div>
                <div className="mt-1.5 max-h-32 space-y-1 overflow-y-auto pr-1">
                  {(wh.brandsStock || []).length > 0 ? (
                    wh.brandsStock?.map((b) => (
                      <div
                        key={b.brandId}
                        className="flex items-center justify-between text-xs py-0.5 border-b border-slate-100 dark:border-slate-800/60 last:border-0"
                      >
                        <span className="truncate max-w-[150px] text-slate-700 dark:text-slate-300">
                          {b.brandName}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {faNum(b.boxes)} کارتن + {faNum(b.packs)} پاکت
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-[11px] text-slate-400 py-1">بدون موجودی ثبت‌شده</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Stock Transfer Form Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <ArrowRightLeft size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              ثبت حواله انتقال کالا بین انبارها
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              انتقال سیگار از انبار به ویترین یا ماشین پخش با ثبت خودکار بهای خرید در مقصد
            </p>
          </div>
        </div>

        <form onSubmit={handleTransfer} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* From Warehouse */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                انبار مبدأ (فرستنده)
              </label>
              <select
                value={fromWhId}
                onChange={(e) => setFromWhId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-medium text-slate-900 transition focus:border-rose-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100"
                required
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id} disabled={w.id === toWhId}>
                    {w.name} ({w.code})
                  </option>
                ))}
              </select>
            </div>

            {/* To Warehouse */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                انبار مقصد (گیرنده)
              </label>
              <select
                value={toWhId}
                onChange={(e) => setToWhId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-medium text-slate-900 transition focus:border-rose-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100"
                required
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id} disabled={w.id === fromWhId}>
                    {w.name} ({w.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Brand */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                برند سیگار
              </label>
              <select
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-medium text-slate-900 transition focus:border-rose-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100"
                required
                disabled={brands.length === 0}
              >
                {brands.length === 0 ? (
                  <option value="">ابتدا محصول سیگار اضافه کنید</option>
                ) : (
                  brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Sale Type & Quantity */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  واحد
                </label>
                <select
                  value={saleType}
                  onChange={(e) => setSaleType(e.target.value as SaleType)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-medium text-slate-900 transition focus:border-rose-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100"
                >
                  <option value="BOX">باکس (کارتن)</option>
                  <option value="PACK">پاکت تکی</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  تعداد
                </label>
                <input
                  type="number"
                  min="1"
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-medium text-slate-900 transition focus:border-rose-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100"
                  required
                />
              </div>
            </div>
          </div>

          {/* Source Live Stock Status */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center gap-2">
              <Boxes size={15} className="text-slate-400" />
              <span>
                موجودی فعلی در مبدأ: <strong>{faNum(sourceStockBoxes)} کارتن</strong> و{' '}
                <strong>{faNum(sourceStockLoosePacks)} پاکت</strong> (مجموع:{' '}
                {faNum(sourceStockPackets)} پاکت)
              </span>
            </div>

            <div className="flex items-center gap-1.5 font-bold">
              {!selectedBrand ? (
                <span className="flex flex-wrap items-center gap-2 text-slate-500 dark:text-slate-400">
                  برای صدور حواله ابتدا محصول سیگار اضافه کنید.
                  <Button type="button" size="sm" variant="outline" onClick={() => openProduct()}>
                    افزودن محصول
                  </Button>
                </span>
              ) : hasEnoughStock ? (
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 size={15} />
                  موجودی کافی است ({faNum(requestedPackets)} پاکت کسر خواهد شد)
                </span>
              ) : (
                <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
                  <AlertCircle size={15} />
                  کسری موجودی! درخواستی {faNum(requestedPackets)} پاکت
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1">
              <input
                type="text"
                placeholder="یادداشت حواله (اختیاری: مثلاً تحویل به آقای حسینی)"
                value={transferNote}
                onChange={(e) => setTransferNote(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 transition focus:border-rose-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100"
              />
            </div>
            <Button
              type="submit"
              disabled={submitting || !hasEnoughStock || fromWhId === toWhId}
              className="gap-1.5"
            >
              <ArrowRightLeft size={16} />
              <span>{submitting ? 'در حال ثبت...' : 'ثبت و صدور حواله انتقال'}</span>
            </Button>
          </div>
        </form>
      </div>

      {/* Transfer History Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Clock size={18} className="text-slate-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              دفترچه تاریخچه حواله‌های انتقال کالا
            </h2>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportTransfers}
            disabled={transfers.length === 0}
            className="gap-1.5"
          >
            <FileSpreadsheet size={14} />
            <span>خروجی اکسل (.xlsx)</span>
          </Button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 dark:border-slate-800">
                <th className="py-2.5 pr-3 font-semibold">شماره</th>
                <th className="py-2.5 px-3 font-semibold">تاریخ و ساعت</th>
                <th className="py-2.5 px-3 font-semibold">مبدأ</th>
                <th className="py-2.5 px-3 font-semibold">مقصد</th>
                <th className="py-2.5 px-3 font-semibold">سیگار</th>
                <th className="py-2.5 px-3 font-semibold">تعداد انتقال</th>
                <th className="py-2.5 px-3 font-semibold">بهای تمام‌شده هر پاکت</th>
                <th className="py-2.5 pl-3 font-semibold">توضیحات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {transfers.length > 0 ? (
                transfers.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3 pr-3 font-mono font-bold text-rose-600 dark:text-rose-400">
                      #{t.transferNumber}
                    </td>
                    <td className="py-3 px-3 text-slate-500 dark:text-slate-400">
                      {t.jalaliDate} <span className="text-[11px] font-mono">({t.time})</span>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-800 dark:text-slate-200">
                      {t.fromWarehouse?.name || t.fromWarehouseId}
                    </td>
                    <td className="py-3 px-3 font-medium text-emerald-600 dark:text-emerald-400">
                      {t.toWarehouse?.name || t.toWarehouseId}
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-900 dark:text-slate-100">
                      {t.brand?.name || t.brandId}
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-800 dark:text-slate-200">
                      {faNum(t.qty)} {t.saleType === 'BOX' ? 'باکس' : 'پاکت'}{' '}
                      <span className="text-[10px] text-slate-400 font-normal">
                        ({faNum(t.totalPackets)} پاکت)
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600 dark:text-slate-400">
                      {toman(t.unitCostPerPacket)}
                    </td>
                    <td className="py-3 pl-3 text-slate-400 truncate max-w-xs">{t.note || '-'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    هنوز هیچ حواله انتقالی ثبت نشده است.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Warehouse Modal */}
      {showWhModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {editingWh ? 'ویرایش انبار' : 'تعریف انبار جدید'}
              </h3>
              <button
                type="button"
                onClick={() => setShowWhModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                aria-label="بستن فرم انبار"
                title="بستن"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveWarehouse} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  نام انبار یا شعبه
                </label>
                <input
                  type="text"
                  placeholder="مثلاً: انبار شعبه ۲ یا ماشین ویزیتور ۱"
                  value={whName}
                  onChange={(e) => setWhName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 transition focus:border-rose-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  کد انگلیسی یکتا
                </label>
                <input
                  type="text"
                  placeholder="مثلاً: BRANCH2 یا VAN1"
                  value={whCode}
                  onChange={(e) => setWhCode(e.target.value.toUpperCase())}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-mono text-slate-900 transition focus:border-rose-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  آدرس یا موقعیت فیزیکی
                </label>
                <input
                  type="text"
                  placeholder="مثلاً: طبقه پایین یا سیار تهرانپارس"
                  value={whLocation}
                  onChange={(e) => setWhLocation(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 transition focus:border-rose-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="whDefault"
                  checked={whIsDefault}
                  onChange={(e) => setWhIsDefault(e.target.checked)}
                  className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                <label htmlFor="whDefault" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  انبار پیش‌فرض خریدها قرار گیرد
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowWhModal(false)}>
                  انصراف
                </Button>
                <Button type="submit" size="sm">
                  ذخیره انبار
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      {whToDelete && (
        <ConfirmDialog
          open
          onClose={() => setWhToDelete(null)}
          title="حذف انبار"
          description={`آیا از حذف انبار «${whToDelete.name}» اطمینان دارید؟ در صورتی که این انبار دارای موجودی کالا باشد، امکان حذف آن وجود نخواهد داشت.`}
          confirmLabel="حذف انبار"
          onConfirm={async () => {
            try {
              await warehousesApi.delete(whToDelete.id);
              notify('انبار با موفقیت حذف شد', 'success');
              setWhToDelete(null);
              await loadData();
            } catch (err: any) {
              notify(err.message || 'خطا در حذف انبار', 'error');
            }
          }}
        />
      )}
    </div>
  );
}
