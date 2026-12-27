import React, { useMemo, useState } from 'react';
import {
  Plus,
  Minus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  LayoutGrid,
  List,
  Package,
  Search,
  Store,
  UserPlus,
  X,
  ImagePlus,
} from 'lucide-react';
import { useDBM } from '../lib/dbmStore';
import { formatBDT, formatNumber, t, todayISO } from '../lib/i18n';
import { compressImageFile } from '../lib/imageUtils';
import { getProductDisplayImage } from '../lib/productImages';
import { InvoiceModal } from './InvoiceModal';
import type { Customer, PaymentMethod, Sale } from '../types/dbm';

interface LineDraft {
  productId: string;
  qty: number;
  freeQty: number;
  unitPrice: number;
  discount: number;
}

export const NewSaleView: React.FC = () => {
  const { data, lang, currentUser, createSale, saveCustomer, showToast } = useDBM();
  const [customerId, setCustomerId] = useState(data.customers[0]?.id || '');
  const [lines, setLines] = useState<LineDraft[]>([]);
  const [selectedProdId, setSelectedProdId] = useState(data.products[0]?.id || '');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [productSearch, setProductSearch] = useState('');
  const [overallDiscount, setOverallDiscount] = useState('0');
  const [paidAmount, setPaidAmount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [trxId, setTrxId] = useState('');
  const [assignDeliveryUid, setAssignDeliveryUid] = useState(
    data.users.find((u) => u.role === 'delivery')?.uid || ''
  );
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [createdSale, setCreatedSale] = useState<Sale | null>(null);

  // Quick Add Customer modal state (keeps order lines intact)
  const [addCustOpen, setAddCustOpen] = useState(false);
  const custFileRef = React.useRef<HTMLInputElement | null>(null);
  const [custForm, setCustForm] = useState({
    shopName: '',
    ownerName: '',
    mobile: '',
    area: '',
    address: '',
    category: 'B' as Customer['category'],
    creditLimit: '30000',
    previousDue: '0',
    photoUrl: '',
  });

  const handleCustPhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 360, 0.72);
      setCustForm((prev) => ({ ...prev, photoUrl: dataUrl }));
    } catch {
      showToast(lang === 'bn' ? 'ছবি আপলোড করা যায়নি' : 'Failed to process image', 'error');
    }
    if (custFileRef.current) custFileRef.current.value = '';
  };

  const handleQuickAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!custForm.shopName.trim() || !custForm.ownerName.trim() || !custForm.mobile.trim()) return;
    const saved = saveCustomer({
      shopName: custForm.shopName,
      ownerName: custForm.ownerName,
      mobile: custForm.mobile,
      area: custForm.area,
      address: custForm.address,
      category: custForm.category,
      creditLimit: Number(custForm.creditLimit) || 0,
      previousDue: Number(custForm.previousDue) || 0,
      currentDue: Number(custForm.previousDue) || 0,
      photoUrl: custForm.photoUrl || undefined,
    });
    setCustomerId(saved.id);
    setAddCustOpen(false);
    setCustForm({
      shopName: '',
      ownerName: '',
      mobile: '',
      area: '',
      address: '',
      category: 'B',
      creditLimit: '30000',
      previousDue: '0',
      photoUrl: '',
    });
  };

  const selectedCustomer = useMemo(
    () => data.customers.find((c) => c.id === customerId),
    [data.customers, customerId]
  );

  const deliveryStaff = useMemo(
    () => data.users.filter((u) => u.role === 'delivery' || u.role === 'admin'),
    [data.users]
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return data.products;
    return data.products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.nameBn.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [data.products, productSearch]);

  const addProductToOrder = (productId: string, stepQty?: number) => {
    const prod = data.products.find((p) => p.id === productId);
    if (!prod) return;
    const addAmount = stepQty ?? Math.max(1, prod.cartonSize > 1 ? prod.cartonSize : 1);
    setLines((prev) => {
      const existsIdx = prev.findIndex((l) => l.productId === prod.id);
      if (existsIdx >= 0) {
        return prev.map((l, idx) =>
          idx === existsIdx ? { ...l, qty: l.qty + addAmount } : l
        );
      }
      return [
        ...prev,
        {
          productId: prod.id,
          qty: addAmount,
          freeQty: 0,
          unitPrice: prod.wholesalePrice,
          discount: 0,
        },
      ];
    });
  };

  const decrementProductInOrder = (productId: string) => {
    const prod = data.products.find((p) => p.id === productId);
    if (!prod) return;
    const step = Math.max(1, prod.cartonSize > 1 ? prod.cartonSize : 1);
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === productId);
      if (!existing) return prev;
      if (existing.qty <= step) {
        return prev.filter((l) => l.productId !== productId);
      }
      return prev.map((l) =>
        l.productId === productId ? { ...l, qty: l.qty - step } : l
      );
    });
  };

  const addLine = () => {
    addProductToOrder(selectedProdId);
  };

  const updateLine = (idx: number, patch: Partial<LineDraft>) => {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  };

  const removeLine = (idx: number) => {
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const summary = useMemo(() => {
    let subtotal = 0;
    let cogs = 0;
    for (const l of lines) {
      const prod = data.products.find((p) => p.id === l.productId);
      const lineTotal = Math.max(0, l.qty * l.unitPrice - l.discount);
      subtotal += lineTotal;
      if (prod) {
        cogs += (l.qty + l.freeQty) * prod.purchasePrice;
      }
    }
    const disc = Math.max(0, Number(overallDiscount) || 0);
    const netTotal = Math.max(0, subtotal - disc);
    const paid = Math.max(0, Math.min(netTotal, Number(paidAmount) || 0));
    const isUnverifiedMfs = paymentMethod !== 'cash' && currentUser?.role !== 'admin';
    const dueAdded = isUnverifiedMfs ? netTotal : netTotal - paid;
    const grossProfit = netTotal - cogs;
    const projectedDue = (selectedCustomer?.currentDue ?? 0) + dueAdded;
    const exceedsCredit =
      selectedCustomer && selectedCustomer.creditLimit > 0 && projectedDue > selectedCustomer.creditLimit;

    return { subtotal, disc, netTotal, paid, cogs, grossProfit, dueAdded, projectedDue, exceedsCredit, isUnverifiedMfs };
  }, [lines, overallDiscount, paidAmount, paymentMethod, currentUser, data.products, selectedCustomer]);

  const handleCreateSale = () => {
    setErrorMsg('');
    if (paymentMethod !== 'cash' && Number(paidAmount) > 0 && !trxId.trim()) {
      setErrorMsg(
        lang === 'bn'
          ? 'বিকাশ/নগদ/ব্যাংক পেমেন্টের জন্য TrxID আবশ্যক'
          : 'Transaction ID (TrxID) is required for MFS/Bank payments'
      );
      return;
    }
    const res = createSale({
      customerId,
      items: lines,
      overallDiscount: Number(overallDiscount) || 0,
      paidAmount: Number(paidAmount) || 0,
      paymentMethod,
      trxId: trxId.trim() || undefined,
      assignDeliveryUid: assignDeliveryUid || undefined,
      note: note.trim() || undefined,
      date: todayISO(),
    });
    if ('error' in res) {
      setErrorMsg(res.error);
      return;
    }
    setCreatedSale(res.sale);
    setLines([]);
    setOverallDiscount('0');
    setPaidAmount('0');
    setTrxId('');
    setNote('');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 lg:gap-5">
      {/* Left 2 Columns: Customer & Items Builder */}
      <div className="xl:col-span-2 space-y-4 min-w-0">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 lg:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'bn' ? '১. দোকান নির্বাচন করুন' : '1. Select Retail Shop'}
            </h3>
            <button
              type="button"
              onClick={() => setAddCustOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'নতুন কাস্টমার' : 'Add Customer'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full min-w-0 px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-600"
            >
              {data.customers.length === 0 ? (
                <option value="">
                  {lang === 'bn' ? 'কোনো কাস্টমার নেই — নতুন যোগ করুন' : 'No customers yet — add new'}
                </option>
              ) : (
                <>
                  {!customerId && (
                    <option value="">
                      {lang === 'bn' ? 'দোকান নির্বাচন করুন...' : 'Select a shop...'}
                    </option>
                  )}
                  {data.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.shopName} {c.area ? `(${c.area})` : ''}
                    </option>
                  ))}
                </>
              )}
            </select>
            {selectedCustomer && (
              <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-100 text-xs flex items-center gap-3 justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
                    {selectedCustomer.photoUrl ? (
                      <img src={selectedCustomer.photoUrl} alt={selectedCustomer.shopName} className="w-full h-full object-cover" />
                    ) : (
                      <Store className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </div>
                  <div className="truncate">
                    <span className="text-slate-500">{lang === 'bn' ? 'বকেয়া:' : 'Due:'}</span>{' '}
                    <span className="font-bold text-red-700 tabular-nums">
                      {formatBDT(selectedCustomer.currentDue, lang)}
                    </span>
                  </div>
                </div>
                <div className="text-slate-500 tabular-nums shrink-0">
                  {lang === 'bn' ? 'সীমা:' : 'Limit:'} {formatBDT(selectedCustomer.creditLimit, lang)}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Add Products with Grid View / List View Switch */}
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 lg:p-5 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'bn' ? '২. পণ্য যোগ করুন' : '2. Add Line Items'}
            </h3>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white text-blue-700 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'গ্রিড ভিউ' : 'Grid View'}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-white text-blue-700 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'তালিকা ভিউ' : 'List View'}
              </button>
            </div>
          </div>

          {viewMode === 'grid' ? (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder={lang === 'bn' ? 'পণ্য খুঁজুন (নাম, SKU বা ক্যাটাগরি)...' : 'Search products by name, SKU, or category...'}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-2.5">
                {filteredProducts.map((p) => {
                  const inOrder = lines.find((l) => l.productId === p.id);
                  const qtySelected = inOrder?.qty || 0;
                  const isLow = p.currentStock <= p.lowStockThreshold;
                  return (
                    <div
                      key={p.id}
                      className={`rounded-xl border transition-all overflow-hidden flex flex-col justify-between bg-white ${
                        qtySelected > 0 ? 'border-blue-600 ring-1 ring-blue-600/20' : 'border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => addProductToOrder(p.id)}
                        className="text-left w-full flex-1 flex flex-col cursor-pointer"
                      >
                        <div className="aspect-[4/3] w-full bg-slate-50 border-b border-slate-100 flex items-center justify-center overflow-hidden">
                          {getProductDisplayImage(p) ? (
                            <img
                              src={getProductDisplayImage(p)}
                              alt={p.nameBn}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="w-7 h-7 text-slate-300" />
                          )}
                        </div>
                        <div className="p-2.5 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">
                              {lang === 'bn' ? p.nameBn : p.name}
                            </div>
                            <div className={`text-[11px] mt-1 tabular-nums ${isLow ? 'text-red-700 font-medium' : 'text-slate-500'}`}>
                              {lang === 'bn' ? 'স্টক:' : 'Stock:'} {formatNumber(p.currentStock, lang)} {p.unit}
                            </div>
                            {p.freeOffer && (
                              <div className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                                {p.freeOffer}
                              </div>
                            )}
                          </div>
                          <div className="mt-1.5 flex items-baseline justify-between gap-1">
                            <span className="text-sm font-bold text-blue-700 tabular-nums">
                              {p.wholesalePrice > 0 ? formatBDT(p.wholesalePrice, lang) : 'TP —'}
                            </span>
                            <span className="text-[10px] text-slate-400 tabular-nums">
                              MRP {formatNumber(p.retailPrice, lang)}
                            </span>
                          </div>
                        </div>
                      </button>

                      <div className="px-2 pb-2 pt-1 flex items-center justify-between gap-1">
                        {qtySelected > 0 ? (
                          <div className="w-full flex items-center justify-between bg-blue-50 rounded-lg p-1">
                            <button
                              type="button"
                              onClick={() => decrementProductInOrder(p.id)}
                              className="w-7 h-7 flex items-center justify-center rounded-md bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-xs font-bold text-blue-800 tabular-nums">
                              {formatNumber(qtySelected, lang)}
                            </span>
                            <button
                              type="button"
                              onClick={() => addProductToOrder(p.id)}
                              className="w-7 h-7 flex items-center justify-center rounded-md bg-blue-700 text-white hover:bg-blue-800 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addProductToOrder(p.id)}
                            className="w-full flex items-center justify-center gap-1 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            {lang === 'bn' ? 'যোগ করুন' : 'Add'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {filteredProducts.length === 0 && (
                  <div className="col-span-full py-8 text-center text-xs text-slate-400">
                    {lang === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি' : 'No matching products'}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={selectedProdId}
                onChange={(e) => setSelectedProdId(e.target.value)}
                className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {data.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameBn} — {formatBDT(p.wholesalePrice, lang)} (স্টক: {p.currentStock})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addLine}
                className="flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {lang === 'bn' ? 'যোগ করুন' : 'Add Item'}
              </button>
            </div>
          )}

          {/* Selected Line Items Editable Table / Mobile Cards */}
          <div className="pt-2 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-700 mb-2">
              {lang === 'bn' ? 'নির্বাচিত পণ্যের তালিকা' : 'Selected Order Items'} ({formatNumber(lines.length, lang)})
            </div>

            {/* Mobile editable line item cards */}
            <div className="md:hidden space-y-2.5">
              {lines.map((l, idx) => {
                const prod = data.products.find((p) => p.id === l.productId);
                const total = Math.max(0, l.qty * l.unitPrice - l.discount);
                return (
                  <div key={l.productId} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                          {getProductDisplayImage(prod) ? (
                            <img src={getProductDisplayImage(prod)} alt={prod?.nameBn || 'Product'} className="w-full h-full object-cover" />
                          ) : (
                            <Package className="w-3.5 h-3.5 text-slate-300" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">{prod?.nameBn}</div>
                          <div className="text-[11px] text-slate-500">
                            {lang === 'bn' ? 'স্টক:' : 'Stock:'} {prod?.currentStock} {prod?.unit}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLine(idx)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-md cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <label>
                        <span className="text-[10px] text-slate-500">{lang === 'bn' ? 'পরিমাণ' : 'Qty'}</span>
                        <input
                          type="number"
                          min="0"
                          value={l.qty}
                          onChange={(e) => updateLine(idx, { qty: Math.max(0, Number(e.target.value)) })}
                          className="mt-0.5 w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-right tabular-nums font-medium"
                        />
                      </label>
                      <label>
                        <span className="text-[10px] text-slate-500">{lang === 'bn' ? 'ফ্রি' : 'Free'}</span>
                        <input
                          type="number"
                          min="0"
                          value={l.freeQty}
                          onChange={(e) => updateLine(idx, { freeQty: Math.max(0, Number(e.target.value)) })}
                          className="mt-0.5 w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-right tabular-nums"
                        />
                      </label>
                      <label>
                        <span className="text-[10px] text-slate-500">{lang === 'bn' ? 'দর (৳)' : 'Price (৳)'}</span>
                        <input
                          type="number"
                          min="0"
                          value={l.unitPrice}
                          onChange={(e) => updateLine(idx, { unitPrice: Math.max(0, Number(e.target.value)) })}
                          className="mt-0.5 w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-right tabular-nums"
                        />
                      </label>
                      <label>
                        <span className="text-[10px] text-slate-500">{lang === 'bn' ? 'ছাড় (৳)' : 'Discount'}</span>
                        <input
                          type="number"
                          min="0"
                          value={l.discount}
                          onChange={(e) => updateLine(idx, { discount: Math.max(0, Number(e.target.value)) })}
                          className="mt-0.5 w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-right tabular-nums"
                        />
                      </label>
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-200 text-xs">
                      <span className="text-slate-500">{lang === 'bn' ? 'মোট' : 'Line Total'}</span>
                      <span className="font-bold text-slate-900 tabular-nums">{formatBDT(total, lang)}</span>
                    </div>
                  </div>
                );
              })}
              {lines.length === 0 && (
                <div className="py-6 text-center text-xs text-slate-400">
                  {lang === 'bn' ? 'উপর থেকে পণ্য নির্বাচন করে যোগ করুন' : 'Select products above to build the invoice'}
                </div>
              )}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 border-y border-slate-200">
                  <tr>
                    <th className="py-2 px-2 font-semibold">{lang === 'bn' ? 'পণ্য' : 'Product'}</th>
                    <th className="py-2 px-2 font-semibold text-right w-20">{lang === 'bn' ? 'পরিমাণ' : 'Qty'}</th>
                    <th className="py-2 px-2 font-semibold text-right w-16">{lang === 'bn' ? 'ফ্রি' : 'Free'}</th>
                    <th className="py-2 px-2 font-semibold text-right w-24">{lang === 'bn' ? 'দর (৳)' : 'Price'}</th>
                    <th className="py-2 px-2 font-semibold text-right w-20">{lang === 'bn' ? 'ছাড়' : 'Disc'}</th>
                    <th className="py-2 px-2 font-semibold text-right">{lang === 'bn' ? 'মোট' : 'Total'}</th>
                    <th className="py-2 px-1 w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lines.map((l, idx) => {
                    const prod = data.products.find((p) => p.id === l.productId);
                    const total = Math.max(0, l.qty * l.unitPrice - l.discount);
                    return (
                      <tr key={l.productId}>
                        <td className="py-2.5 px-2">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                              {getProductDisplayImage(prod) ? (
                                <img src={getProductDisplayImage(prod)} alt={prod?.nameBn || 'Product'} className="w-full h-full object-cover" />
                              ) : (
                                <Package className="w-3 h-3 text-slate-300" />
                              )}
                            </div>
                            <div>
                              <div className="font-semibold text-slate-900">{prod?.nameBn}</div>
                              <div className="text-[11px] text-slate-400">
                                স্টক: {prod?.currentStock} {prod?.unit}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2 px-2 text-right">
                          <input
                            type="number"
                            min="0"
                            value={l.qty}
                            onChange={(e) => updateLine(idx, { qty: Math.max(0, Number(e.target.value)) })}
                            className="w-16 px-2 py-1 border border-slate-200 rounded text-right tabular-nums"
                          />
                        </td>
                        <td className="py-2 px-2 text-right">
                          <input
                            type="number"
                            min="0"
                            value={l.freeQty}
                            onChange={(e) => updateLine(idx, { freeQty: Math.max(0, Number(e.target.value)) })}
                            className="w-14 px-2 py-1 border border-slate-200 rounded text-right tabular-nums"
                          />
                        </td>
                        <td className="py-2 px-2 text-right">
                          <input
                            type="number"
                            min="0"
                            value={l.unitPrice}
                            onChange={(e) => updateLine(idx, { unitPrice: Math.max(0, Number(e.target.value)) })}
                            className="w-20 px-2 py-1 border border-slate-200 rounded text-right tabular-nums"
                          />
                        </td>
                        <td className="py-2 px-2 text-right">
                          <input
                            type="number"
                            min="0"
                            value={l.discount}
                            onChange={(e) => updateLine(idx, { discount: Math.max(0, Number(e.target.value)) })}
                            className="w-16 px-2 py-1 border border-slate-200 rounded text-right tabular-nums"
                          />
                        </td>
                        <td className="py-2 px-2 text-right font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                          {formatBDT(total, lang)}
                        </td>
                        <td className="py-2 px-1 text-right">
                          <button onClick={() => removeLine(idx)} className="text-slate-400 hover:text-red-600 p-1 cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {lines.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        {lang === 'bn' ? 'উপর থেকে পণ্য নির্বাচন করে যোগ করুন' : 'Select products above to build the invoice'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Payment & Totals */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 lg:p-5 h-fit space-y-4">
        <h3 className="text-sm font-bold text-slate-900">
          {lang === 'bn' ? '৩. বিল ও পেমেন্ট সারসংক্ষেপ' : '3. Payment Summary'}
        </h3>

        <div className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-500">{lang === 'bn' ? 'সাব-টোটাল' : 'Subtotal'}</span>
            <span className="tabular-nums font-medium">{formatBDT(summary.subtotal, lang)}</span>
          </div>
          <label className="flex items-center justify-between gap-2">
            <span className="text-slate-500">{lang === 'bn' ? 'অতিরিক্ত ছাড় (৳)' : 'Overall Discount'}</span>
            <input
              type="number"
              min="0"
              value={overallDiscount}
              onChange={(e) => setOverallDiscount(e.target.value)}
              className="w-24 px-2 py-1 border border-slate-200 rounded text-right tabular-nums"
            />
          </label>
          <div className="flex justify-between text-base font-bold text-slate-900 border-y border-slate-200 py-2.5">
            <span>{lang === 'bn' ? 'সর্বমোট বিল' : 'Net Total'}</span>
            <span className="tabular-nums">{formatBDT(summary.netTotal, lang)}</span>
          </div>
          {currentUser?.role === 'admin' && (
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>{lang === 'bn' ? 'আনুমানিক লাভ (COGS বাদে)' : 'Est. Gross Profit'}</span>
              <span className="tabular-nums text-emerald-700 font-semibold">
                {formatBDT(summary.grossProfit, lang)}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-3 text-xs pt-2 border-t border-slate-100">
          <label className="block">
            <span className="font-medium text-slate-600">{lang === 'bn' ? 'পেমেন্ট মাধ্যম' : 'Payment Method'}</span>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm"
            >
              <option value="cash">{t('cash', lang)}</option>
              <option value="bkash">{t('bkash', lang)}</option>
              <option value="nagad">{t('nagad', lang)}</option>
              <option value="bank">{t('bank', lang)}</option>
            </select>
          </label>

          <label className="block">
            <div className="flex justify-between items-center">
              <span className="font-medium text-slate-600">{lang === 'bn' ? 'জমা / পরিশোধ (৳)' : 'Paid Amount (৳)'}</span>
              <button
                type="button"
                onClick={() => setPaidAmount(String(summary.netTotal))}
                className="text-blue-700 font-medium hover:underline cursor-pointer"
              >
                {lang === 'bn' ? 'পূর্ণ পরিশোধ' : 'Full Paid'}
              </button>
            </div>
            <input
              type="number"
              min="0"
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-sm tabular-nums font-semibold"
            />
          </label>

          {paymentMethod !== 'cash' && Number(paidAmount) > 0 && (
            <label className="block">
              <span className="font-medium text-slate-600">TrxID / Reference *</span>
              <input
                value={trxId}
                onChange={(e) => setTrxId(e.target.value)}
                placeholder="e.g. BKS8821K9"
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono"
              />
            </label>
          )}

          {summary.isUnverifiedMfs && Number(paidAmount) > 0 && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px]">
              {lang === 'bn'
                ? 'অ্যাডমিন ম্যানুয়াল যাচাই না করা পর্যন্ত এই MFS পেমেন্ট "যাচাই অপেক্ষমাণ" থাকবে।'
                : 'Non-cash payments remain Pending Verification until manually confirmed by Admin.'}
            </div>
          )}

          <label className="block">
            <span className="font-medium text-slate-600">{lang === 'bn' ? 'ডেলিভারি দায়িত্ব' : 'Assign Delivery'}</span>
            <select
              value={assignDeliveryUid}
              onChange={(e) => setAssignDeliveryUid(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm"
            >
              <option value="">{lang === 'bn' ? 'সরাসরি হস্তান্তর (চালান নেই)' : 'Direct handoff (no challan)'}</option>
              {deliveryStaff.map((u) => (
                <option key={u.uid} value={u.uid}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="font-medium text-slate-600">{lang === 'bn' ? 'মন্তব্য' : 'Note'}</span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </label>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs flex justify-between">
          <span className="text-slate-600">{lang === 'bn' ? 'এই চালানে নতুন বাকি' : 'Due on Invoice'}</span>
          <span className="font-bold text-red-700 tabular-nums">{formatBDT(summary.dueAdded, lang)}</span>
        </div>

        {summary.exceedsCredit && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {lang === 'bn'
                ? `সতর্কতা: মোট বকেয়া ${formatBDT(summary.projectedDue, lang)} ক্রেডিট সীমা অতিক্রম করবে!`
                : `Warning: Projected due ${formatBDT(summary.projectedDue, lang)} exceeds credit limit!`}
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
            {errorMsg}
          </div>
        )}

        <button
          onClick={handleCreateSale}
          disabled={lines.length === 0}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          {lang === 'bn' ? 'চালান তৈরি ও সংরক্ষণ করুন' : 'Create & Save Invoice'}
        </button>

        <p className="text-[11px] text-slate-400 text-center">
          {lang === 'bn'
            ? `মোট ${formatNumber(lines.reduce((s, l) => s + l.qty + l.freeQty, 0), lang)} পিস স্টক থেকে সমন্বয় হবে।`
            : `${lines.reduce((s, l) => s + l.qty + l.freeQty, 0)} units will be deducted atomically.`}
        </p>
      </div>

      {createdSale && <InvoiceModal sale={createdSale} onClose={() => setCreatedSale(null)} />}

      {/* Quick Add Customer Modal inside Order Screen */}
      {addCustOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-hidden">
          <form
            onSubmit={handleQuickAddCustomer}
            className="bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden"
          >
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-bold text-slate-900">
                {lang === 'bn' ? 'নতুন কাস্টমার যোগ করুন' : 'Quick Add Customer'}
              </h3>
              <button
                type="button"
                onClick={() => setAddCustOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm flex-1 overflow-y-auto">
              {/* Optional Photo Picker */}
              <div className="sm:col-span-2 flex flex-wrap items-center gap-3 sm:gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="w-14 h-14 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
                  {custForm.photoUrl ? (
                    <img src={custForm.photoUrl} alt="Shop preview" className="w-full h-full object-cover" />
                  ) : (
                    <Store className="w-5 h-5 text-slate-300" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-slate-700">
                    {lang === 'bn' ? 'দোকান / কাস্টমারের ছবি (ঐচ্ছিক)' : 'Shop / Customer Photo (Optional)'}
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <input
                      ref={custFileRef}
                      type="file"
                      accept="image/*"
                      onChange={handleCustPhotoPick}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => custFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      {custForm.photoUrl
                        ? lang === 'bn' ? 'ছবি পরিবর্তন' : 'Change'
                        : lang === 'bn' ? 'ছবি যোগ করুন' : 'Upload Photo'}
                    </button>
                    {custForm.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setCustForm((prev) => ({ ...prev, photoUrl: '' }))}
                        className="text-xs text-red-600 hover:underline cursor-pointer"
                      >
                        {lang === 'bn' ? 'মুছুন' : 'Remove'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <label className="sm:col-span-2">
                <span className="text-xs font-medium text-slate-600">
                  {lang === 'bn' ? 'দোকানের নাম *' : 'Shop Name *'}
                </span>
                <input
                  required
                  value={custForm.shopName}
                  onChange={(e) => setCustForm({ ...custForm, shopName: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">
                  {lang === 'bn' ? 'মালিকের নাম *' : 'Owner Name *'}
                </span>
                <input
                  required
                  value={custForm.ownerName}
                  onChange={(e) => setCustForm({ ...custForm, ownerName: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">
                  {lang === 'bn' ? 'মোবাইল *' : 'Mobile *'}
                </span>
                <input
                  required
                  value={custForm.mobile}
                  onChange={(e) => setCustForm({ ...custForm, mobile: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:border-blue-600"
                />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">
                  {lang === 'bn' ? 'এলাকা / রুট' : 'Area / Route'}
                </span>
                <input
                  value={custForm.area}
                  onChange={(e) => setCustForm({ ...custForm, area: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">
                  {lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}
                </span>
                <select
                  value={custForm.category}
                  onChange={(e) => setCustForm({ ...custForm, category: e.target.value as Customer['category'] })}
                  className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="A">A (Priority)</option>
                  <option value="B">B (Regular)</option>
                  <option value="C">C (New)</option>
                  <option value="Wholesale">Wholesale</option>
                  <option value="Retail">Retail</option>
                </select>
              </label>
              <label className="sm:col-span-2">
                <span className="text-xs font-medium text-slate-600">
                  {lang === 'bn' ? 'ঠিকানা' : 'Address'}
                </span>
                <input
                  value={custForm.address}
                  onChange={(e) => setCustForm({ ...custForm, address: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">
                  {lang === 'bn' ? 'ক্রেডিট সীমা (৳)' : 'Credit Limit (৳)'}
                </span>
                <input
                  type="number"
                  min="0"
                  value={custForm.creditLimit}
                  onChange={(e) => setCustForm({ ...custForm, creditLimit: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
                />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">
                  {lang === 'bn' ? 'পূর্বের বকেয়া (৳)' : 'Opening Due (৳)'}
                </span>
                <input
                  type="number"
                  value={custForm.previousDue}
                  onChange={(e) => setCustForm({ ...custForm, previousDue: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
                />
              </label>
            </div>
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-2 shrink-0 pb-safe">
              <button
                type="button"
                onClick={() => setAddCustOpen(false)}
                className="px-4 py-2.5 sm:py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer"
              >
                {t('cancel', lang)}
              </button>
              <button
                type="submit"
                className="px-4 py-2.5 sm:py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                {lang === 'bn' ? 'সংরক্ষণ ও নির্বাচন করুন' : 'Save & Select'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
