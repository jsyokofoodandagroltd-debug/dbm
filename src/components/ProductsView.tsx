import React, { useMemo, useRef, useState } from 'react';
import { Plus, Search, Pencil, Trash2, X, AlertTriangle, Package, ImagePlus } from 'lucide-react';
import { useDBM } from '../lib/dbmStore';
import { formatBDT, formatNumber, t } from '../lib/i18n';
import { compressImageFile } from '../lib/imageUtils';
import { getProductDisplayImage } from '../lib/productImages';
import type { Product } from '../types/dbm';

export const ProductsView: React.FC = () => {
  const { data, lang, currentUser, saveProduct, deleteProduct, showToast } = useDBM();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [quickPhotoTarget, setQuickPhotoTarget] = useState<Product | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const quickFileInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    name: '',
    nameBn: '',
    sku: '',
    category: data.categories[0]?.nameBn || 'ভোজ্য তেল',
    unit: 'পিস',
    cartonSize: '12',
    purchasePrice: '',
    wholesalePrice: '',
    retailPrice: '',
    openingStock: '0',
    lowStockThreshold: '20',
    batchNo: '',
    expiryDate: '',
    freeOffer: '',
    imageUrl: '',
  });

  const isAdmin = currentUser?.role === 'admin';

  const categories = useMemo(
    () =>
      Array.from(
        new Set([
          ...data.categories.map((c) => c.nameBn),
          ...data.products.map((p) => p.category),
        ])
      ).filter(Boolean),
    [data.categories, data.products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.products.filter((p) => {
      if (catFilter !== 'all' && p.category !== catFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.nameBn.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.batchNo.toLowerCase().includes(q)
      );
    });
  }, [data.products, search, catFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      nameBn: '',
      sku: '',
      category: data.categories[0]?.nameBn || 'ভোজ্য তেল',
      unit: 'পিস',
      cartonSize: '12',
      purchasePrice: '',
      wholesalePrice: '',
      retailPrice: '',
      openingStock: '0',
      lowStockThreshold: '20',
      batchNo: `B-${new Date().getFullYear().toString().slice(-2)}01`,
      expiryDate: '',
      freeOffer: '',
      imageUrl: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name || p.nameBn || '',
      nameBn: p.nameBn || p.name || '',
      sku: p.sku || '',
      category: p.category || '',
      unit: p.unit || 'পিস',
      cartonSize: String(p.cartonSize ?? 1),
      purchasePrice: String(p.purchasePrice ?? 0),
      wholesalePrice: String(p.wholesalePrice ?? 0),
      retailPrice: String(p.retailPrice ?? 0),
      openingStock: String(p.openingStock ?? 0),
      lowStockThreshold: String(p.lowStockThreshold ?? 10),
      batchNo: p.batchNo || '',
      expiryDate: p.expiryDate || '',
      freeOffer: p.freeOffer || '',
      imageUrl: p.imageUrl || '',
    });
    setModalOpen(true);
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 360, 0.72);
      setForm((prev) => ({ ...prev, imageUrl: dataUrl }));
    } catch {
      showToast(lang === 'bn' ? 'ছবি আপলোড করা যায়নি' : 'Failed to process image', 'error');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleQuickPhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = quickPhotoTarget;
    if (!file || !target) return;
    try {
      const dataUrl = await compressImageFile(file, 360, 0.72);
      saveProduct({ ...target, imageUrl: dataUrl });
    } catch {
      showToast(lang === 'bn' ? 'ছবি আপলোড করা যায়নি' : 'Failed to process image', 'error');
    }
    setQuickPhotoTarget(null);
    if (quickFileInputRef.current) quickFileInputRef.current.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      showToast(lang === 'bn' ? 'শুধুমাত্র অ্যাডমিন পণ্য যোগ বা সম্পাদনা করতে পারেন' : 'Only admin can add or edit products', 'error');
      return;
    }
    const trimmedNameBn = form.nameBn.trim();
    const trimmedSku = form.sku.trim();
    if (!trimmedNameBn || !trimmedSku) {
      showToast(
        lang === 'bn' ? 'পণ্যের নাম এবং SKU পূরণ করুন' : 'Please enter product name and SKU',
        'error'
      );
      return;
    }
    saveProduct({
      id: editing?.id,
      name: form.name.trim() || trimmedNameBn,
      nameBn: trimmedNameBn,
      sku: trimmedSku,
      category: form.category.trim() || 'অন্যান্য',
      unit: form.unit.trim() || 'পিস',
      cartonSize: Math.max(1, Number(form.cartonSize) || 1),
      purchasePrice: Math.max(0, Number(form.purchasePrice) || 0),
      wholesalePrice: Math.max(0, Number(form.wholesalePrice) || 0),
      retailPrice: Math.max(0, Number(form.retailPrice) || Number(form.wholesalePrice) || 0),
      openingStock: editing ? editing.openingStock : Math.max(0, Number(form.openingStock) || 0),
      currentStock: editing ? editing.currentStock : Math.max(0, Number(form.openingStock) || 0),
      lowStockThreshold: Math.max(0, Number(form.lowStockThreshold) || 10),
      batchNo: form.batchNo.trim() || '—',
      expiryDate: form.expiryDate,
      freeOffer: form.freeOffer.trim(),
      imageUrl: form.imageUrl,
    });
    setModalOpen(false);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteProduct(deleteTarget.id);
    setDeleteTarget(null);
  };

  const totalStockValue = filtered.reduce((s, p) => s + Math.max(0, p.currentStock) * p.purchasePrice, 0);

  return (
    <div className="space-y-4">
      <input
        ref={quickFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleQuickPhotoPick}
        className="hidden"
      />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-500">
          {formatNumber(filtered.length, lang)} {lang === 'bn' ? 'টি পণ্য' : 'products'} ·{' '}
          {lang === 'bn' ? 'মোট ক্রয়মূল্য:' : 'Inventory cost:'}{' '}
          <span className="font-semibold text-slate-900 tabular-nums">{formatBDT(totalStockValue, lang)}</span>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openAdd}
            className="flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {lang === 'bn' ? 'নতুন পণ্য যোগ করুন' : 'Add Product'}
          </button>
        )}
      </div>

      {!isAdmin && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            {lang === 'bn'
              ? 'পণ্য যোগ, সম্পাদনা বা মুছতে ডিস্ট্রিবিউটর অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।'
              : 'Sign in with a Distributor Admin account to add, edit, or delete products.'}
          </span>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'bn' ? 'পণ্যের নাম, SKU বা ব্যাচ খুঁজুন...' : 'Search name, SKU, or batch...'}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-600"
        >
          <option value="all">{lang === 'bn' ? 'সব ক্যাটাগরি' : 'All Categories'}</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Product Table / Mobile Cards */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Mobile card list */}
        <div className="md:hidden divide-y divide-slate-100">
          {filtered.map((p) => {
            const isLow = p.currentStock <= p.lowStockThreshold;
            const cartons = Math.floor(p.currentStock / Math.max(1, p.cartonSize));
            const loose = p.currentStock % Math.max(1, p.cartonSize);
            return (
              <div key={p.id} className="p-3.5 space-y-2.5">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => {
                      if (!isAdmin) return;
                      setQuickPhotoTarget(p);
                      quickFileInputRef.current?.click();
                    }}
                    title={isAdmin ? (lang === 'bn' ? 'ছবি পরিবর্তন করতে ট্যাপ করুন' : 'Tap to change photo') : undefined}
                    className={`relative w-12 h-12 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0 ${
                      isAdmin ? 'cursor-pointer hover:border-blue-400' : 'cursor-default'
                    }`}
                  >
                    {getProductDisplayImage(p) ? (
                      <img src={getProductDisplayImage(p)} alt={p.nameBn} className="w-full h-full object-cover" />
                    ) : (
                      <Package className="w-5 h-5 text-slate-400" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-slate-900 truncate">{lang === 'bn' ? p.nameBn : p.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                      {p.sku} · {p.category} · 1 ctn = {p.cartonSize}
                    </div>
                    {p.freeOffer && (
                      <div className="text-[11px] font-semibold text-emerald-700 mt-0.5">{p.freeOffer}</div>
                    )}
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        title={lang === 'bn' ? 'সম্পাদনা' : 'Edit'}
                        aria-label={lang === 'bn' ? 'সম্পাদনা' : 'Edit'}
                        className="p-2 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        title={lang === 'bn' ? 'মুছুন' : 'Delete'}
                        aria-label={lang === 'bn' ? 'মুছুন' : 'Delete'}
                        className="p-2 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'ক্রয় (DP)' : 'DP'}</div>
                    <div className="font-semibold tabular-nums text-slate-700">{formatBDT(p.purchasePrice, lang, true)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'পাইকারি (TP)' : 'TP'}</div>
                    <div className="font-bold tabular-nums text-slate-900">
                      {p.wholesalePrice > 0 ? formatBDT(p.wholesalePrice, lang) : '—'}
                    </div>
                    <div className="text-[10px] text-slate-400 tabular-nums">MRP {formatNumber(p.retailPrice, lang)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'স্টক' : 'Stock'}</div>
                    <div className={`font-bold tabular-nums inline-flex items-center gap-1 ${isLow ? 'text-red-700' : 'text-slate-900'}`}>
                      {isLow && <AlertTriangle className="w-3 h-3" />}
                      {formatNumber(p.currentStock, lang)} {p.unit}
                    </div>
                    {p.cartonSize > 1 && (
                      <div className="text-[10px] text-slate-400 tabular-nums">
                        {formatNumber(cartons, lang)} ctn + {formatNumber(loose, lang)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="py-10 text-center text-xs text-slate-500">
              {lang === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি' : 'No products found'}
            </div>
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'পণ্য ও SKU' : 'Product / SKU'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'ক্রয় দর' : 'Purchase'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'পাইকারি দর' : 'Wholesale'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'স্টক (কার্টন/পিস)' : 'Stock (Ctn/Pc)'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'ব্যাচ ও মেয়াদ' : 'Batch & Expiry'}</th>
                {isAdmin && <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => {
                const isLow = p.currentStock <= p.lowStockThreshold;
                const cartons = Math.floor(p.currentStock / Math.max(1, p.cartonSize));
                const loose = p.currentStock % Math.max(1, p.cartonSize);
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={!isAdmin}
                          onClick={() => {
                            if (!isAdmin) return;
                            setQuickPhotoTarget(p);
                            quickFileInputRef.current?.click();
                          }}
                          title={isAdmin ? (lang === 'bn' ? 'ছবি পরিবর্তন করতে ক্লিক করুন' : 'Click to upload photo') : undefined}
                          className={`w-10 h-10 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0 ${
                            isAdmin ? 'cursor-pointer hover:border-blue-400' : 'cursor-default'
                          }`}
                        >
                          {getProductDisplayImage(p) ? (
                            <img
                              src={getProductDisplayImage(p)}
                              alt={p.nameBn}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">{lang === 'bn' ? p.nameBn : p.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {p.sku} · 1 ctn = {p.cartonSize} {p.unit}
                            {p.freeOffer ? (
                              <span className="text-emerald-700 font-sans font-semibold ml-1.5">· {p.freeOffer}</span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{p.category}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-700 whitespace-nowrap">
                      {formatBDT(p.purchasePrice, lang, true)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-slate-900">
                        {p.wholesalePrice > 0 ? formatBDT(p.wholesalePrice, lang) : '—'}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        MRP {formatBDT(p.retailPrice, lang)}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className={`font-semibold tabular-nums flex items-center justify-end gap-1 ${isLow ? 'text-red-700' : 'text-slate-900'}`}>
                        {isLow && <AlertTriangle className="w-3.5 h-3.5" />}
                        {formatNumber(p.currentStock, lang)} {p.unit}
                      </div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {p.cartonSize > 1
                          ? `${formatNumber(cartons, lang)} ctn + ${formatNumber(loose, lang)}`
                          : p.unit}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      <div className="font-mono">{p.batchNo}</div>
                      <div className="text-[11px]">{p.expiryDate || '—'}</div>
                    </td>
                    {isAdmin && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          title={lang === 'bn' ? 'সম্পাদনা' : 'Edit'}
                          aria-label={lang === 'bn' ? 'সম্পাদনা' : 'Edit'}
                          className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-md cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          title={lang === 'bn' ? 'মুছুন' : 'Delete'}
                          aria-label={lang === 'bn' ? 'মুছুন' : 'Delete'}
                          className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer ml-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="py-10 text-center text-slate-500">
                    {lang === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি' : 'No products found'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal with Product Image Upload */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-hidden">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden"
          >
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-bold text-slate-900">
                {editing
                  ? lang === 'bn' ? 'পণ্য সম্পাদনা' : 'Edit Product'
                  : lang === 'bn' ? 'নতুন পণ্য যোগ করুন' : 'Add New Product'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm flex-1 overflow-y-auto">
              {/* Product Image Picker */}
              <div className="sm:col-span-2 flex flex-wrap items-center gap-3 sm:gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="w-16 h-16 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
                  {getProductDisplayImage({
                    imageUrl: form.imageUrl,
                    category: form.category,
                    name: form.name,
                    nameBn: form.nameBn,
                    sku: form.sku,
                  }) ? (
                    <img
                      src={getProductDisplayImage({
                        imageUrl: form.imageUrl,
                        category: form.category,
                        name: form.name,
                        nameBn: form.nameBn,
                        sku: form.sku,
                      })}
                      alt="Product preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package className="w-6 h-6 text-slate-300" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-slate-700">
                    {lang === 'bn' ? 'পণ্যের ছবি' : 'Product Photo'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {lang === 'bn' ? 'অফলাইনে নিরাপদে সংরক্ষিত হয় (JPG/PNG)' : 'Compressed & saved locally for offline use'}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImagePick}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      {form.imageUrl
                        ? lang === 'bn' ? 'ছবি পরিবর্তন' : 'Change'
                        : lang === 'bn' ? 'ছবি যোগ করুন' : 'Upload Photo'}
                    </button>
                    {form.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                        className="text-xs text-red-600 hover:underline cursor-pointer"
                      >
                        {lang === 'bn' ? 'মুছুন' : 'Remove'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <label className="sm:col-span-2">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'পণ্যের নাম (বাংলা) *' : 'Product Name (Bangla) *'}</span>
                <input required value={form.nameBn} onChange={(e) => setForm({ ...form, nameBn: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600" />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ইংরেজি নাম' : 'English Name'}</span>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600" />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">SKU *</span>
                <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-blue-600" />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}</span>
                <input list="product-categories" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600" />
                <datalist id="product-categories">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'একক ও কার্টন সাইজ' : 'Unit & Pieces/Carton'}</span>
                <div className="mt-1 flex gap-2">
                  <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="w-1/2 px-2.5 py-2 border border-slate-200 rounded-lg" placeholder="বোতল" />
                  <input type="number" min="1" value={form.cartonSize} onChange={(e) => setForm({ ...form, cartonSize: e.target.value })} className="w-1/2 px-2.5 py-2 border border-slate-200 rounded-lg tabular-nums" />
                </div>
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ক্রয় মূল্য (৳) *' : 'Purchase Price (৳) *'}</span>
                <input required type="number" step="any" min="0" value={form.purchasePrice} onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'পাইকারি মূল্য (৳) *' : 'Wholesale Price (৳) *'}</span>
                <input required type="number" step="any" min="0" value={form.wholesalePrice} onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'খুচরা মূল্য (৳)' : 'Retail Price (৳)'}</span>
                <input type="number" step="any" min="0" value={form.retailPrice} onChange={(e) => setForm({ ...form, retailPrice: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
              </label>
              {!editing && (
                <label>
                  <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'প্রারম্ভিক স্টক (পিস)' : 'Opening Stock (pcs)'}</span>
                  <input type="number" min="0" value={form.openingStock} onChange={(e) => setForm({ ...form, openingStock: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
                </label>
              )}
              <label>
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'লো-স্টক সীমা' : 'Low Stock Threshold'}</span>
                <input type="number" min="0" value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ব্যাচ নং' : 'Batch No.'}</span>
                <input value={form.batchNo} onChange={(e) => setForm({ ...form, batchNo: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg font-mono" />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'মেয়াদ উত্তীর্ণের তারিখ' : 'Expiry Date'}</span>
                <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
              </label>
              <label className="sm:col-span-2">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ফ্রি অফার (যেমন: 72+4 free)' : 'Bonus / Free Offer (e.g. 72+4 free)'}</span>
                <input value={form.freeOffer} onChange={(e) => setForm({ ...form, freeOffer: e.target.value })} placeholder="72+4 free" className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
              </label>
            </div>
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-2 shrink-0 pb-safe">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2.5 sm:py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer">
                {t('cancel', lang)}
              </button>
              <button type="submit" className="px-4 py-2.5 sm:py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer">
                {t('save', lang)}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-sm p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-red-50 text-red-700 flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900">
                  {lang === 'bn' ? 'পণ্যটি মুছে ফেলবেন?' : 'Delete this product?'}
                </h3>
                <p className="text-xs text-slate-600 mt-1 break-words">
                  {lang === 'bn'
                    ? `"${deleteTarget.nameBn}" (${deleteTarget.sku}) স্থায়ীভাবে তালিকা থেকে মুছে যাবে।`
                    : `"${deleteTarget.name}" (${deleteTarget.sku}) will be removed from the catalog.`}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                {t('cancel', lang)}
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg cursor-pointer"
              >
                {lang === 'bn' ? 'হ্যাঁ, মুছুন' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
