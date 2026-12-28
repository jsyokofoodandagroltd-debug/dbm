import React, { useEffect, useRef, useState } from 'react';
import { Plus, RefreshCw, Download, Upload, RotateCcw, X, ImagePlus } from 'lucide-react';
import { useDBM } from '../lib/dbmStore';
import { downloadJSONBackup } from '../lib/exportUtils';
import { compressImageFile } from '../lib/imageUtils';
import { formatBDT, formatNumber, t, todayISO } from '../lib/i18n';
import brandEmblem from '../assets/images/dbm_official_logo.png';
import { PWAInstallButton } from './PWAInstallButton';
import type { DBMDatabase, UserRole } from '../types/dbm';

export const StaffView: React.FC = () => {
  const { data, lang, saveStaff, markAttendance } = useDBM();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'sales' as UserRole,
    salary: '15000',
    dailySalesTarget: '35000',
    collectionTarget: '25000',
  });
  const today = todayISO();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveStaff({
      name: form.name,
      email: form.email,
      phone: form.phone,
      role: form.role,
      salary: Number(form.salary) || 0,
      dailySalesTarget: Number(form.dailySalesTarget) || 0,
      collectionTarget: Number(form.collectionTarget) || 0,
    });
    setModalOpen(false);
    setForm({ name: '', email: '', phone: '', role: 'sales', salary: '15000', dailySalesTarget: '35000', collectionTarget: '25000' });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          {formatNumber(data.users.length, lang)} {lang === 'bn' ? 'জন স্টাফ ও অ্যাডমিন' : 'team members'}
        </div>
        <button onClick={() => setModalOpen(true)} className="flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap">
          <Plus className="w-4 h-4" />
          {lang === 'bn' ? 'নতুন স্টাফ যোগ' : 'Add Staff'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        {data.users.map((u) => {
          const att = data.attendance.find((a) => a.staffUid === u.uid && a.date === today);
          return (
            <div key={u.uid} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate">{u.name}</h3>
                  <div className="text-xs text-slate-500 mt-0.5 truncate">{u.role.toUpperCase()} · {u.phone || u.email}</div>
                </div>
                <span className="text-xs font-medium text-emerald-700 shrink-0">{u.status}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 p-2.5 rounded-lg">
                <div className="min-w-0">
                  <div className="text-slate-400 text-[10px] sm:text-xs truncate">{lang === 'bn' ? 'বেতন' : 'Salary'}</div>
                  <div className="font-semibold tabular-nums truncate">{formatBDT(u.salary, lang)}</div>
                </div>
                <div className="min-w-0">
                  <div className="text-slate-400 text-[10px] sm:text-xs truncate">{lang === 'bn' ? 'বিক্রয় টার্গেট' : 'Sales Target'}</div>
                  <div className="font-semibold tabular-nums truncate">{formatBDT(u.dailySalesTarget, lang)}</div>
                </div>
                <div className="min-w-0">
                  <div className="text-slate-400 text-[10px] sm:text-xs truncate">{lang === 'bn' ? 'আদায় টার্গেট' : 'Collection'}</div>
                  <div className="font-semibold tabular-nums truncate">{formatBDT(u.collectionTarget, lang)}</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                <span className="text-slate-500">
                  {lang === 'bn' ? 'আজকের হাজিরা:' : 'Today:'} <strong>{att ? att.status : '—'}</strong>
                </span>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => markAttendance(u.uid, 'present')} className="px-2.5 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-md font-medium cursor-pointer">
                    {lang === 'bn' ? 'উপস্থিত' : 'Present'}
                  </button>
                  <button onClick={() => markAttendance(u.uid, 'absent')} className="px-2.5 py-1.5 bg-red-50 text-red-700 hover:bg-red-100 rounded-md font-medium cursor-pointer">
                    {lang === 'bn' ? 'অনুপস্থিত' : 'Absent'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-hidden">
          <form onSubmit={handleSave} className="bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-2xl w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-bold text-slate-900">{lang === 'bn' ? 'নতুন স্টাফ' : 'Add Staff Member'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 sm:p-5 space-y-3 text-sm overflow-y-auto flex-1">
              <input required placeholder={lang === 'bn' ? 'নাম *' : 'Full Name *'} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
              <input required type="email" placeholder={lang === 'bn' ? 'ইমেইল *' : 'Email *'} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
              <input placeholder={lang === 'bn' ? 'মোবাইল' : 'Phone'} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })} className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                <option value="sales">{t('salesRole', lang)}</option>
                <option value="delivery">{t('deliveryRole', lang)}</option>
                <option value="admin">{t('admin', lang)}</option>
              </select>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input type="number" placeholder="Salary" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} className="px-2.5 py-2 border border-slate-200 rounded-lg tabular-nums" />
                <input type="number" placeholder="Sales Tgt" value={form.dailySalesTarget} onChange={(e) => setForm({ ...form, dailySalesTarget: e.target.value })} className="px-2.5 py-2 border border-slate-200 rounded-lg tabular-nums" />
                <input type="number" placeholder="Collect Tgt" value={form.collectionTarget} onChange={(e) => setForm({ ...form, collectionTarget: e.target.value })} className="px-2.5 py-2 border border-slate-200 rounded-lg tabular-nums" />
              </div>
            </div>
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-2 shrink-0 pb-safe">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2.5 sm:py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg cursor-pointer">{t('cancel', lang)}</button>
              <button type="submit" className="px-4 py-2.5 sm:py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg cursor-pointer">{t('save', lang)}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const {
    data,
    lang,
    currentUser,
    updateSettings,
    syncNow,
    retryFailedSyncs,
    pendingSyncCount,
    failedSyncCount,
    restoreBackup,
    resetDemoData,
    firebaseUser,
    showToast,
  } = useDBM();

  const isAdmin = Boolean(currentUser);
  const [form, setForm] = useState(data.settings);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setForm((prev) => ({ ...prev, logoDataUrl: data.settings.logoDataUrl }));
  }, [data.settings.logoDataUrl]);

  const handleLogoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 320, 0.82, true);
      setForm((prev) => ({ ...prev, logoDataUrl: dataUrl }));
      updateSettings({ logoDataUrl: dataUrl });
    } catch {
      showToast(lang === 'bn' ? 'লোগো আপলোড করা যায়নি' : 'Failed to process logo image', 'error');
    }
    if (logoInputRef.current) logoInputRef.current.value = '';
  };

  const handleLogoRemove = () => {
    setForm((prev) => ({ ...prev, logoDataUrl: '' }));
    updateSettings({ logoDataUrl: '' });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as DBMDatabase;
        restoreBackup(parsed);
      } catch {
        // Handled silently
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 lg:gap-5">
      {/* Business Settings */}
      <form onSubmit={handleSave} className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 min-w-0">
        <h3 className="text-sm font-bold text-slate-900">
          {lang === 'bn' ? 'ব্যবসায়িক ও চালান সেটিংস' : 'Business & Invoice Settings'}
        </h3>

        {!isAdmin && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
            {lang === 'bn'
              ? 'প্রতিষ্ঠানের তথ্য, লোগো ও চালান সেটিংস পরিবর্তন করতে অ্যাডমিন অ্যাকাউন্ট দিয়ে প্রবেশ করুন।'
              : 'Sign in as Admin to edit business details, logo, and invoice settings.'}
          </div>
        )}

        {/* Registered Distributor Logo Upload */}
        <div className="flex flex-wrap items-center gap-3.5 sm:gap-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="w-20 h-20 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0 p-1.5">
            <img
              src={form.logoDataUrl || brandEmblem}
              alt="Distributor logo"
              onError={(e) => {
                if (e.currentTarget.src !== brandEmblem) e.currentTarget.src = brandEmblem;
              }}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex-1 min-w-[180px]">
            <div className="text-xs font-semibold text-slate-800">
              {lang === 'bn' ? 'রেজিস্টার্ড ডিস্ট্রিবিউটর ও ব্র্যান্ডিং লোগো' : 'Registered Distributor & Branding Logo'}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
              {lang === 'bn'
                ? 'ডিফল্টভাবে অফিশিয়াল DBM লোগোটি লগইন পেজ, ড্যাশবোর্ড, চালান ও অ্যাপ আইকন হিসেবে ব্যবহৃত হচ্ছে। কাস্টম লোগো আপলোড করলে তা ব্র্যান্ডিংয়ে পরিবর্তন হবে।'
                : 'The official DBM logo is used by default on Login, Dashboard, Invoices, and as the App Icon. Upload a custom logo to override branding.'}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoPick}
                className="hidden"
              />
              {isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    {form.logoDataUrl
                      ? lang === 'bn' ? 'লোগো পরিবর্তন' : 'Change Logo'
                      : lang === 'bn' ? 'কাস্টম লোগো আপলোড' : 'Upload Custom Logo'}
                  </button>
                  {form.logoDataUrl && (
                    <button
                      type="button"
                      onClick={handleLogoRemove}
                      className="px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      {lang === 'bn' ? 'DBM লোগো ফিরিয়ে আনুন' : 'Reset to DBM Logo'}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <PWAInstallButton lang={lang} variant="card" />

        <fieldset disabled={!isAdmin} className="space-y-4 disabled:opacity-75">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
          <label>
            <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'প্রতিষ্ঠানের নাম (বাংলা)' : 'Business Name (Bangla)'}</span>
            <input value={form.businessNameBn} onChange={(e) => setForm({ ...form, businessNameBn: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
          </label>
          <label>
            <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'প্রতিষ্ঠানের নাম (ইংরেজি)' : 'Business Name (English)'}</span>
            <input value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
          </label>
          <label className="sm:col-span-2">
            <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ঠিকানা' : 'Address'}</span>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
          </label>
          <label>
            <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'মোবাইল' : 'Phone'}</span>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
          </label>
          <label>
            <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ইনভয়েস প্রিফিক্স ও প্রিন্টার' : 'Invoice Prefix & Paper'}</span>
            <div className="mt-1 flex flex-col sm:flex-row gap-2">
              <input value={form.invoicePrefix} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })} className="w-full sm:w-1/2 px-3 py-2 border border-slate-200 rounded-lg font-mono" />
              <select value={form.printerPaperSize} onChange={(e) => setForm({ ...form, printerPaperSize: e.target.value as 'A4' | '80mm' | '58mm' })} className="w-full sm:w-1/2 px-3 py-2 border border-slate-200 rounded-lg bg-white">
                <option value="A4">A4 PDF</option>
                <option value="80mm">80mm Thermal</option>
                <option value="58mm">58mm Thermal</option>
              </select>
            </div>
          </label>
          <label>
            <span className="text-xs font-medium text-slate-600">bKash Merchant</span>
            <input value={form.bkashNumber} onChange={(e) => setForm({ ...form, bkashNumber: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
          </label>
          <label>
            <span className="text-xs font-medium text-slate-600">Nagad Merchant</span>
            <input value={form.nagadNumber} onChange={(e) => setForm({ ...form, nagadNumber: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
          </label>
          <label className="sm:col-span-2">
            <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ব্যাংক অ্যাকাউন্ট' : 'Bank Account'}</span>
            <input value={form.bankAccount} onChange={(e) => setForm({ ...form, bankAccount: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
          </label>
          <label className="sm:col-span-2">
            <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'চালানের ফুটার নোট' : 'Invoice Footer Note'}</span>
            <input value={form.invoiceFooter} onChange={(e) => setForm({ ...form, invoiceFooter: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
          </label>
        </div>
        {isAdmin && (
          <button type="submit" className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer">
            {t('save', lang)}
          </button>
        )}
        </fieldset>
      </form>

      {/* Offline Sync Queue & Backup/Restore */}
      <div className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            {lang === 'bn' ? 'অফলাইন সিঙ্ক কিউ' : 'Offline Sync Queue'}
          </h3>
          <div className="text-xs text-slate-600 space-y-1">
            <div>{lang === 'bn' ? 'সিঙ্ক অপেক্ষমাণ:' : 'Pending Sync:'} <strong className="tabular-nums">{formatNumber(pendingSyncCount, lang)}</strong></div>
            <div>{lang === 'bn' ? 'সিঙ্ক ব্যর্থ:' : 'Sync Failed:'} <strong className="tabular-nums text-red-700">{formatNumber(failedSyncCount, lang)}</strong></div>
            <div>{lang === 'bn' ? 'ক্লাউড লগইন:' : 'Cloud Auth:'} <strong>{firebaseUser ? firebaseUser.email : (lang === 'bn' ? 'লোকাল মোড' : 'Local only')}</strong></div>
          </div>
          <div className="flex flex-col gap-2">
            <button onClick={syncNow} className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'এখনই সিঙ্ক করুন' : 'Sync Pending Now'}
            </button>
            {failedSyncCount > 0 && (
              <button onClick={retryFailedSyncs} className="px-3 py-2 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg cursor-pointer">
                {lang === 'bn' ? 'ব্যর্থ সিঙ্ক পুনরায় চেষ্টা করুন' : 'Retry Failed Syncs'}
              </button>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900">
            {lang === 'bn' ? 'ব্যাকআপ ও রিস্টোর' : 'Backup & Restore'}
          </h3>
          <button
            onClick={() => downloadJSONBackup(data, `DBM_Backup_${todayISO()}`)}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {lang === 'bn' ? 'JSON ব্যাকআপ ডাউনলোড' : 'Download JSON Backup'}
          </button>
          {isAdmin && (
            <>
              <input ref={fileRef} type="file" accept="application/json" onChange={handleRestore} className="hidden" />
              <button
                onClick={() => fileRef.current?.click()}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'ব্যাকআপ ফাইল রিস্টোর' : 'Restore Backup JSON'}
              </button>
              <button
                onClick={resetDemoData}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'সব ডেটা পরিষ্কার করুন' : 'Clear All Data'}
              </button>
            </>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-2">
            {lang === 'bn' ? 'সাম্প্রতিক অডিট লগ' : 'Recent Audit Logs'}
          </h3>
          <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 text-[11px]">
            {data.auditLogs.slice(0, 12).map((log) => (
              <div key={log.id} className="py-1.5">
                <div className="font-semibold text-slate-800">{log.action} · {log.actorName}</div>
                <div className="text-slate-500">{log.summary}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
