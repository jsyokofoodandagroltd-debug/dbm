import React, { useMemo, useRef, useState } from 'react';
import { Plus, Search, Pencil, X, BookOpen, MapPin, Phone, Store, ImagePlus } from 'lucide-react';
import { useDBM } from '../lib/dbmStore';
import { formatBDT, formatDateDisplay, formatNumber, t } from '../lib/i18n';
import { compressImageFile } from '../lib/imageUtils';
import type { Customer } from '../types/dbm';

export const CustomersView: React.FC = () => {
  const { data, lang, saveCustomer, showToast } = useDBM();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [ledgerCustomer, setLedgerCustomer] = useState<Customer | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    shopName: '',
    ownerName: '',
    mobile: '',
    address: '',
    area: '',
    category: 'B' as Customer['category'],
    creditLimit: '30000',
    previousDue: '0',
    gpsLat: '',
    gpsLng: '',
    photoUrl: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.customers.filter((c) => {
      if (!q) return true;
      return (
        c.shopName.toLowerCase().includes(q) ||
        c.ownerName.toLowerCase().includes(q) ||
        c.mobile.toLowerCase().includes(q) ||
        c.area.toLowerCase().includes(q)
      );
    });
  }, [data.customers, search]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      shopName: '',
      ownerName: '',
      mobile: '',
      address: '',
      area: '',
      category: 'B',
      creditLimit: '30000',
      previousDue: '0',
      gpsLat: '',
      gpsLng: '',
      photoUrl: '',
    });
    setModalOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setForm({
      shopName: c.shopName,
      ownerName: c.ownerName,
      mobile: c.mobile,
      address: c.address,
      area: c.area,
      category: c.category,
      creditLimit: String(c.creditLimit),
      previousDue: String(c.previousDue),
      gpsLat: c.gpsLat ? String(c.gpsLat) : '',
      gpsLng: c.gpsLng ? String(c.gpsLng) : '',
      photoUrl: c.photoUrl || '',
    });
    setModalOpen(true);
  };

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 360, 0.72);
      setForm((prev) => ({ ...prev, photoUrl: dataUrl }));
    } catch {
      showToast(lang === 'bn' ? 'ছবি আপলোড করা যায়নি' : 'Failed to process image', 'error');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveCustomer({
      id: editing?.id,
      shopName: form.shopName,
      ownerName: form.ownerName,
      mobile: form.mobile,
      address: form.address,
      area: form.area,
      category: form.category,
      creditLimit: Number(form.creditLimit) || 0,
      previousDue: Number(form.previousDue) || 0,
      currentDue: editing ? editing.currentDue : Number(form.previousDue) || 0,
      gpsLat: form.gpsLat ? Number(form.gpsLat) : undefined,
      gpsLng: form.gpsLng ? Number(form.gpsLng) : undefined,
      photoUrl: form.photoUrl || undefined,
      createdAt: editing?.createdAt,
    });
    setModalOpen(false);
  };

  const customerLedgerRows = useMemo(() => {
    if (!ledgerCustomer) return [];
    return data.customerLedger.filter((l) => l.partyId === ledgerCustomer.id);
  }, [data.customerLedger, ledgerCustomer]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-500">
          {formatNumber(filtered.length, lang)} {lang === 'bn' ? 'টি দোকান' : 'retail shops'} ·{' '}
          {lang === 'bn' ? 'মোট বকেয়া:' : 'Total due:'}{' '}
          <span className="font-semibold text-red-700 tabular-nums">
            {formatBDT(filtered.reduce((s, c) => s + Math.max(0, c.currentDue), 0), lang)}
          </span>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          {lang === 'bn' ? 'নতুন দোকান যোগ করুন' : 'Add Customer'}
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'bn' ? 'দোকান, মালিক, মোবাইল বা এলাকা খুঁজুন...' : 'Search shop, owner, mobile, or area...'}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
        {filtered.map((c) => {
          const overLimit = c.creditLimit > 0 && c.currentDue > c.creditLimit;
          return (
            <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                      {c.photoUrl ? (
                        <img src={c.photoUrl} alt={c.shopName} className="w-full h-full object-cover" />
                      ) : (
                        <Store className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] text-slate-500">
                        {c.category} · {c.area || '—'}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 mt-0.5 truncate">{c.shopName}</h3>
                      <div className="text-xs text-slate-600 mt-0.5">{c.ownerName}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => openEdit(c)}
                    className="p-1.5 text-slate-400 hover:text-blue-700 hover:bg-blue-50 rounded-md cursor-pointer shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="mt-3 space-y-1 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {c.mobile}
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{c.address || '—'}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] text-slate-500">
                    {lang === 'bn' ? 'বর্তমান বকেয়া' : 'Current Due'}
                    {overLimit ? (lang === 'bn' ? ' · সীমা অতিক্রম' : ' · Over Limit') : ''}
                  </div>
                  <div className={`text-base font-bold tabular-nums ${c.currentDue > 0 ? 'text-red-700' : 'text-emerald-700'}`}>
                    {formatBDT(c.currentDue, lang)}
                  </div>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    {lang === 'bn' ? 'ক্রেডিট সীমা:' : 'Limit:'} {formatBDT(c.creditLimit, lang)}
                  </div>
                </div>
                <button
                  onClick={() => setLedgerCustomer(c)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'লেজার' : 'Ledger'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Customer Modal with Shop Photo Upload */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-hidden">
          <form onSubmit={handleSubmit} className="bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-bold text-slate-900">
                {editing ? (lang === 'bn' ? 'দোকানের তথ্য সম্পাদনা' : 'Edit Customer') : lang === 'bn' ? 'নতুন দোকান যোগ করুন' : 'Add Customer'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm flex-1 overflow-y-auto">
              {/* Customer / Shop Photo Picker */}
              <div className="sm:col-span-2 flex flex-wrap items-center gap-3 sm:gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="w-16 h-16 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
                  {form.photoUrl ? (
                    <img src={form.photoUrl} alt="Shop preview" className="w-full h-full object-cover" />
                  ) : (
                    <Store className="w-6 h-6 text-slate-300" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-slate-700">
                    {lang === 'bn' ? 'দোকান / কাস্টমারের ছবি' : 'Shop / Customer Photo'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {lang === 'bn' ? 'অফলাইনে নিরাপদে সংরক্ষিত হয় (JPG/PNG)' : 'Compressed & saved locally for offline use'}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoPick}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      {form.photoUrl
                        ? lang === 'bn' ? 'ছবি পরিবর্তন' : 'Change'
                        : lang === 'bn' ? 'ছবি যোগ করুন' : 'Upload Photo'}
                    </button>
                    {form.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, photoUrl: '' }))}
                        className="text-xs text-red-600 hover:underline cursor-pointer"
                      >
                        {lang === 'bn' ? 'মুছুন' : 'Remove'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <label className="sm:col-span-2">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'দোকানের নাম *' : 'Shop Name *'}</span>
                <input required value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'মালিকের নাম *' : 'Owner Name *'}</span>
                <input required value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'মোবাইল *' : 'Mobile *'}</span>
                <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'এলাকা/রুট' : 'Area / Route'}</span>
                <input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}</span>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Customer['category'] })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                  <option value="A">A (Priority)</option>
                  <option value="B">B (Regular)</option>
                  <option value="C">C (New)</option>
                  <option value="Wholesale">Wholesale</option>
                  <option value="Retail">Retail</option>
                </select>
              </label>
              <label className="sm:col-span-2">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ঠিকানা' : 'Address'}</span>
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ক্রেডিট সীমা (৳)' : 'Credit Limit (৳)'}</span>
                <input type="number" min="0" value={form.creditLimit} onChange={(e) => setForm({ ...form, creditLimit: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
              </label>
              {!editing && (
                <label>
                  <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'পূর্বের বকেয়া (৳)' : 'Opening Due (৳)'}</span>
                  <input type="number" value={form.previousDue} onChange={(e) => setForm({ ...form, previousDue: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
                </label>
              )}
              <label>
                <span className="text-xs font-medium text-slate-600">GPS Lat</span>
                <input type="number" step="any" value={form.gpsLat} onChange={(e) => setForm({ ...form, gpsLat: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" placeholder="23.8103" />
              </label>
              <label>
                <span className="text-xs font-medium text-slate-600">GPS Lng</span>
                <input type="number" step="any" value={form.gpsLng} onChange={(e) => setForm({ ...form, gpsLng: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" placeholder="90.4125" />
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

      {/* Customer Ledger Modal */}
      {ledgerCustomer && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-hidden">
          <div className="bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                  {ledgerCustomer.photoUrl ? (
                    <img src={ledgerCustomer.photoUrl} alt={ledgerCustomer.shopName} className="w-full h-full object-cover" />
                  ) : (
                    <Store className="w-4 h-4 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    {ledgerCustomer.shopName} — {lang === 'bn' ? 'গ্রাহক লেজার' : 'Customer Ledger'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {ledgerCustomer.mobile} · {lang === 'bn' ? 'বর্তমান বকেয়া:' : 'Current Due:'}{' '}
                    <span className="font-semibold text-red-700">{formatBDT(ledgerCustomer.currentDue, lang)}</span>
                  </p>
                </div>
              </div>
              <button onClick={() => setLedgerCustomer(null)} className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overflow-x-auto pb-safe">
              <table className="w-full min-w-[520px] text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="py-2 px-4 font-semibold">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                    <th className="py-2 px-4 font-semibold">{lang === 'bn' ? 'বিবরণ' : 'Particulars'}</th>
                    <th className="py-2 px-4 font-semibold text-right">{lang === 'bn' ? 'ডেবিট (বিক্রয়)' : 'Debit'}</th>
                    <th className="py-2 px-4 font-semibold text-right">{lang === 'bn' ? 'ক্রেডিট (জমা)' : 'Credit'}</th>
                    <th className="py-2 px-4 font-semibold text-right">{lang === 'bn' ? 'ব্যালেন্স' : 'Balance'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customerLedgerRows.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2.5 px-4 whitespace-nowrap text-slate-600">{formatDateDisplay(row.date, lang)}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{row.note}</div>
                        <div className="text-[11px] font-mono text-slate-400">{row.referenceNo}</div>
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-red-700">{row.debit > 0 ? formatBDT(row.debit, lang) : '—'}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-emerald-700">{row.credit > 0 ? formatBDT(row.credit, lang) : '—'}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-slate-900">{formatBDT(row.balanceAfter, lang)}</td>
                    </tr>
                  ))}
                  {customerLedgerRows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        {lang === 'bn' ? 'কোনো লেজার এন্ট্রি নেই' : 'No ledger entries yet'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
