import React, { useState } from 'react';
import { ShieldCheck, Truck, UserCheck, ArrowRight, Globe, Wifi, WifiOff, AlertCircle, Copy, Check, X } from 'lucide-react';
import { useDBM } from '../lib/dbmStore';
import brandEmblem from '../assets/images/dbm_official_logo.png';
import warehouseHero from '../assets/images/dbm_warehouse_hero_1798347400349.jpg';
import { PWAInstallButton } from './PWAInstallButton';
import type { UserProfile } from '../types/dbm';

export const LoginView: React.FC = () => {
  const {
    data,
    lang,
    setLang,
    isOnline,
    authError,
    authErrorCode,
    clearAuthError,
    loginWithGoogle,
    loginAsRoleProfile,
  } = useDBM();
  const [selectedRole, setSelectedRole] = useState<'admin' | 'sales' | 'delivery'>('admin');
  const [signingIn, setSigningIn] = useState(false);
  const [copiedDomain, setCopiedDomain] = useState(false);

  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
  const handleCopyDomain = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(currentHost);
        setCopiedDomain(true);
        window.setTimeout(() => setCopiedDomain(false), 2000);
      }
    } catch {
      // Ignore clipboard failures on restricted browsers
    }
  };

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      await loginWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  const nowIso = new Date().toISOString();
  const usersList = Array.isArray(data.users) ? data.users : [];
  const roleProfileMap: Record<'admin' | 'sales' | 'delivery', UserProfile> = {
    admin: usersList.find((u) => u.role === 'admin') || {
      uid: 'admin-default',
      distributorId: data.settings.id,
      name: lang === 'bn' ? 'অ্যাডমিন' : 'Admin',
      email: data.settings.email || '',
      phone: '',
      role: 'admin',
      status: 'active',
      salary: 0,
      dailySalesTarget: 0,
      collectionTarget: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    sales: usersList.find((u) => u.role === 'sales') || {
      uid: 'sales-local',
      distributorId: data.settings.id,
      name: lang === 'bn' ? 'সেলস স্টাফ' : 'Sales Staff',
      email: '',
      phone: '',
      role: 'sales',
      status: 'active',
      salary: 0,
      dailySalesTarget: 0,
      collectionTarget: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    delivery: usersList.find((u) => u.role === 'delivery') || {
      uid: 'delivery-local',
      distributorId: data.settings.id,
      name: lang === 'bn' ? 'ডেলিভারি ম্যান' : 'Delivery Man',
      email: '',
      phone: '',
      role: 'delivery',
      status: 'active',
      salary: 0,
      dailySalesTarget: 0,
      collectionTarget: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  };

  const handleOfflineEnter = () => {
    loginAsRoleProfile(roleProfileMap[selectedRole]);
  };

  const roleOptions: {
    id: 'admin' | 'sales' | 'delivery';
    title: string;
    desc: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    {
      id: 'admin',
      title: lang === 'bn' ? 'ডিস্ট্রিবিউটর অ্যাডমিন' : 'Distributor Admin',
      desc:
        lang === 'bn'
          ? 'পূর্ণ নিয়ন্ত্রণ: হিসাব, স্টক, পেমেন্ট যাচাই, স্টাফ ও রিপোর্ট'
          : 'Full access: accounts, stock, MFS verification, staff & reports',
      icon: ShieldCheck,
    },
    {
      id: 'sales',
      title: lang === 'bn' ? 'সেলস স্টাফ' : 'Sales Staff',
      desc:
        lang === 'bn'
          ? 'দোকান ব্যবস্থাপনা, সরাসরি বিক্রয় ও বকেয়া আদায়'
          : 'Customer records, direct sales invoices & due collection',
      icon: UserCheck,
    },
    {
      id: 'delivery',
      title: lang === 'bn' ? 'ডেলিভারি ম্যান' : 'Delivery Man',
      desc:
        lang === 'bn'
          ? 'নির্ধারিত ডেলিভারি নিশ্চিতকরণ, আদায় ও ডেলিভারি খরচ'
          : 'Assigned challans, delivery proof, collection & expenses',
      icon: Truck,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Brand / Hero Panel */}
      <div className="relative lg:w-1/2 bg-slate-900 text-white flex flex-col justify-between overflow-hidden min-h-[220px] sm:min-h-[260px] lg:min-h-screen">
        <img
          src={warehouseHero}
          alt="Distribution warehouse"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-blue-950/75 to-slate-950/60" />

        <div className="relative z-10 p-5 sm:p-6 lg:p-12 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <img
              src={data.settings.logoDataUrl || brandEmblem}
              alt={data.settings.businessName || 'DBM logo'}
              onError={(e) => {
                if (e.currentTarget.src !== brandEmblem) e.currentTarget.src = brandEmblem;
              }}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-contain bg-white p-1 border border-white/40 shadow-md shrink-0"
            />
            <span className="font-display font-bold text-base sm:text-lg tracking-tight truncate">
              {data.settings.businessNameBn && data.settings.businessNameBn !== 'ডিস্ট্রিবিউটর বিজনেস ম্যানেজমেন্ট'
                ? (lang === 'bn'
                    ? data.settings.businessNameBn
                    : data.settings.businessName) || 'DBM'
                : 'DBM'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-200 whitespace-nowrap">
            {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4 text-amber-300" />}
            <span>{isOnline ? (lang === 'bn' ? 'অনলাইন' : 'Online') : lang === 'bn' ? 'অফলাইন' : 'Offline'}</span>
          </div>
        </div>

        <div className="relative z-10 p-5 sm:p-6 lg:p-12 max-w-xl">
          <p className="text-[11px] sm:text-xs font-medium tracking-wide text-blue-200 mb-2 sm:mb-3">
            {lang === 'bn' ? 'অভ্যন্তরীণ ব্যবসা ব্যবস্থাপনা · বিটুবি ডিস্ট্রিবিউশন' : 'Internal Business Console · Wholesale Distribution'}
          </p>
          <h1 className="text-xl sm:text-2xl lg:text-4xl font-bold leading-tight text-balance mb-3 sm:mb-4">
            {lang === 'bn'
              ? 'ডিস্ট্রিবিউটর বিজনেস ম্যানেজমেন্ট'
              : 'Distributor Business Management'}
          </h1>
          <p className="text-xs sm:text-sm lg:text-base text-slate-200 leading-relaxed mb-5 sm:mb-8">
            {lang === 'bn'
              ? 'বিক্রয়, বাকি ও আদায়, বিকাশ/নগদ যাচাই, স্টক, ডেলিভারি চালান, ক্রয়, ক্যাশবুক ও লাভ-ক্ষতির সম্পূর্ণ হিসাব — ইন্টারনেট ছাড়াই নির্ভরযোগ্যভাবে পরিচালিত।'
              : 'Manage wholesale sales, customer dues, manual bKash/Nagad verification, inventory batches, delivery challans, accounts, and P&L — built offline-first.'}
          </p>
          <div className="grid grid-cols-3 gap-2 sm:gap-4 border-t border-white/15 pt-4 sm:pt-5 text-[11px] sm:text-xs text-slate-200">
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-semibold text-white tabular-nums truncate">BDT (৳)</div>
              <div className="text-slate-300 mt-0.5 truncate">{lang === 'bn' ? 'মুদ্রা ও হিসাব' : 'Native currency'}</div>
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-semibold text-white tabular-nums truncate">20</div>
              <div className="text-slate-300 mt-0.5 truncate">{lang === 'bn' ? 'ডেটা মডিউল' : 'Data collections'}</div>
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-semibold text-white truncate">Offline-first</div>
              <div className="text-slate-300 mt-0.5 truncate">{lang === 'bn' ? 'সিঙ্ক কিউসহ' : 'Idempotent queue'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sign-In Panel */}
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-6 py-7 sm:py-10 lg:px-16 bg-white">
        <div className="w-full max-w-md mx-auto">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-6 sm:mb-8">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={data.settings.logoDataUrl || brandEmblem}
                alt={data.settings.businessName || 'DBM logo'}
                onError={(e) => {
                  if (e.currentTarget.src !== brandEmblem) e.currentTarget.src = brandEmblem;
                }}
                className="w-14 h-14 rounded-2xl object-contain bg-white p-1 border border-slate-200 shadow-sm shrink-0"
              />
              <div className="min-w-0">
                <h2 className="text-xl lg:text-2xl font-bold text-slate-900">
                  {lang === 'bn' ? 'অ্যাকাউন্টে প্রবেশ করুন' : 'Sign in to DBM'}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {lang === 'bn'
                    ? 'শুধুমাত্র অনুমোদিত ডিস্ট্রিবিউটর স্টাফ ও অ্যাডমিনের জন্য'
                    : 'Authorized distributor staff and admins only'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'English' : 'বাংলা'}
            </button>
          </div>

          {/* Primary Firebase Google Sign-In */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4 bg-white rounded-full p-0.5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
            <span>
              {signingIn
                ? lang === 'bn'
                  ? 'প্রবেশ করা হচ্ছে...'
                  : 'Signing in...'
                : lang === 'bn'
                ? 'Google দিয়ে লগইন করুন (ক্লাউড সিঙ্ক)'
                : 'Continue with Google (Cloud Sync)'}
            </span>
          </button>

          {authError && (
            <div className="mt-3 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs leading-relaxed">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="font-medium break-words">{authError}</p>
                  {authErrorCode === 'auth/unauthorized-domain' && currentHost && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <code className="px-2 py-1 rounded bg-white border border-red-200 text-[11px] font-mono text-red-800 break-all">
                        {currentHost}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyDomain}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-700 hover:bg-red-800 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        {copiedDomain ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedDomain
                          ? lang === 'bn'
                            ? 'কপি হয়েছে'
                            : 'Copied'
                          : lang === 'bn'
                          ? 'ডোমেইন কপি করুন'
                          : 'Copy domain'}
                      </button>
                    </div>
                  )}
                  <p className="text-[11px] text-red-700">
                    {lang === 'bn'
                      ? 'এখনই কাজ করতে চাইলে নিচে থেকে রোল সিলেক্ট করে "নির্বাচিত রোলে প্রবেশ করুন" বাটনে ক্লিক করুন।'
                      : 'To start working immediately, select a role below and tap "Open Selected Role Workspace".'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearAuthError}
                  aria-label="Dismiss error"
                  className="text-red-500 hover:text-red-700 p-0.5 shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200" />
            <span>{lang === 'bn' ? 'অথবা অফলাইন/রোল প্রোফাইল' : 'Or offline role workspace'}</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="space-y-2.5 mb-5">
            {roleOptions.map((opt) => {
              const Icon = opt.icon;
              const active = selectedRole === opt.id;
              const profile = roleProfileMap[opt.id];
              return (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setSelectedRole(opt.id)}
                  className={`w-full text-left p-3.5 rounded-lg border transition-colors flex items-start gap-3 cursor-pointer ${
                    active
                      ? 'border-blue-600 bg-blue-50/70'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      active ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                      <span className="text-sm font-semibold text-slate-900">{opt.title}</span>
                      {profile && (
                        <span className="text-xs text-slate-500 truncate">{profile.name}</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 leading-snug">{opt.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleOfflineEnter}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-blue-700 bg-white border border-blue-200 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
          >
            <span>
              {lang === 'bn'
                ? 'নির্বাচিত রোলে প্রবেশ করুন'
                : 'Open Selected Role Workspace'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="mt-3">
            <PWAInstallButton lang={lang} variant="primary" />
          </div>

          <p className="mt-6 text-xs text-slate-400 leading-relaxed text-center">
            {lang === 'bn'
              ? 'কাস্টমার সেলফ-রেজিস্ট্রেশন বা অনলাইন অর্ডারিং বন্ধ রাখা হয়েছে। সব বিক্রয় ও কাস্টমার রেকর্ড অভ্যন্তরীণভাবে পরিচালিত হয়।'
              : 'No customer self-registration or public ordering. All records are managed internally by authorized distributor staff.'}
          </p>
        </div>
      </div>
    </div>
  );
};
