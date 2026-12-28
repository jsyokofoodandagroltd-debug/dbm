import React, { useState } from 'react';
import {
  LayoutDashboard,
  Package,
  Users,
  Receipt,
  PlusCircle,
  Wallet,
  Boxes,
  ShoppingBag,
  Factory,
  Truck,
  CreditCard,
  BookOpen,
  BarChart3,
  UserCog,
  Settings,
  RefreshCw,
  Wifi,
  WifiOff,
  LogOut,
  Menu,
  X,
  Globe,
  Bell,
  AlertTriangle,
} from 'lucide-react';
import { useDBM } from '../lib/dbmStore';
import { t, formatNumber } from '../lib/i18n';
import brandEmblem from '../assets/images/dbm_official_logo.png';
import { PWAInstallButton } from './PWAInstallButton';
import type { ScreenId, UserRole } from '../types/dbm';

interface NavItem {
  id: ScreenId;
  icon: React.FC<{ className?: string }>;
  roles: UserRole[];
  section: 'main' | 'ops' | 'finance' | 'admin';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', icon: LayoutDashboard, roles: ['admin', 'sales', 'delivery'], section: 'main' },
  { id: 'new_sale', icon: PlusCircle, roles: ['admin', 'sales', 'delivery'], section: 'main' },
  { id: 'sales', icon: Receipt, roles: ['admin', 'sales', 'delivery'], section: 'main' },
  { id: 'dues', icon: Wallet, roles: ['admin', 'sales', 'delivery'], section: 'main' },
  { id: 'customers', icon: Users, roles: ['admin', 'sales', 'delivery'], section: 'ops' },
  { id: 'products', icon: Package, roles: ['admin', 'sales', 'delivery'], section: 'ops' },
  { id: 'stock', icon: Boxes, roles: ['admin', 'sales', 'delivery'], section: 'ops' },
  { id: 'deliveries', icon: Truck, roles: ['admin', 'sales', 'delivery'], section: 'ops' },
  { id: 'purchases', icon: ShoppingBag, roles: ['admin', 'sales', 'delivery'], section: 'finance' },
  { id: 'suppliers', icon: Factory, roles: ['admin', 'sales', 'delivery'], section: 'finance' },
  { id: 'expenses', icon: CreditCard, roles: ['admin', 'sales', 'delivery'], section: 'finance' },
  { id: 'accounts', icon: BookOpen, roles: ['admin', 'sales', 'delivery'], section: 'finance' },
  { id: 'reports', icon: BarChart3, roles: ['admin', 'sales', 'delivery'], section: 'admin' },
  { id: 'staff', icon: UserCog, roles: ['admin', 'sales', 'delivery'], section: 'admin' },
  { id: 'settings', icon: Settings, roles: ['admin', 'sales', 'delivery'], section: 'admin' },
];

interface AppShellProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ activeScreen, onNavigate, children }) => {
  const {
    data,
    lang,
    setLang,
    isOnline,
    isSyncing,
    syncNow,
    pendingSyncCount,
    failedSyncCount,
    currentUser,
    logout,
    toast,
    markNotificationRead,
  } = useDBM();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const role = currentUser?.role || 'sales';
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role));
  const notifications = Array.isArray(data.notifications) ? data.notifications : [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const bottomOrder: ScreenId[] = ['dashboard', 'new_sale', 'dues', 'customers'];
  const mobileBottomItems = bottomOrder
    .map((id) => visibleItems.find((i) => i.id === id))
    .filter((i): i is NavItem => Boolean(i));

  const roleLabel =
    role === 'admin' ? t('admin', lang) : role === 'sales' ? t('salesRole', lang) : t('deliveryRole', lang);

  const sectionLabels: Record<NavItem['section'], string> = {
    main: lang === 'bn' ? 'প্রধান কার্যক্রম' : 'Core Operations',
    ops: lang === 'bn' ? 'পণ্য ও সরবরাহ' : 'Inventory & Fleet',
    finance: lang === 'bn' ? 'ক্রয় ও হিসাব' : 'Purchasing & Finance',
    admin: lang === 'bn' ? 'বিশ্লেষণ ও পরিচালনা' : 'Reports & Admin',
  };

  const handleNav = (id: ScreenId) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const renderSidebarLinks = () => {
    const sections: NavItem['section'][] = ['main', 'ops', 'finance', 'admin'];
    return sections.map((sec) => {
      const group = visibleItems.filter((i) => i.section === sec);
      if (group.length === 0) return null;
      return (
        <div key={sec} className="mb-5">
          <div className="px-3 mb-1.5 text-[11px] font-medium text-slate-400">
            {sectionLabels[sec]}
          </div>
          <div className="space-y-0.5">
            {group.map((item) => {
              const Icon = item.icon;
              const active = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-blue-700 text-white font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t(item.id, lang)}</span>
                </button>
              );
            })}
          </div>
        </div>
      );
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col w-64 bg-white border-r border-slate-200 fixed inset-y-0 left-0 z-30">
        <div className="px-5 h-16 flex items-center gap-3 border-b border-slate-200 shrink-0">
          <img
            src={data.settings.logoDataUrl || brandEmblem}
            alt={data.settings.businessName || 'DBM'}
            onError={(e) => {
              if (e.currentTarget.src !== brandEmblem) e.currentTarget.src = brandEmblem;
            }}
            className="w-9 h-9 rounded-lg object-contain bg-white border border-slate-200 p-0.5 shrink-0"
          />
          <div className="min-w-0">
            <div className="font-display font-bold text-slate-900 text-sm leading-none truncate">
              {t('appShort', lang)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 truncate">
              {(lang === 'bn' ? data.settings.businessNameBn : data.settings.businessName) || t('appShort', lang)}
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">{renderSidebarLinks()}</nav>

        <div className="p-3 border-t border-slate-200 shrink-0 space-y-2">
          <PWAInstallButton lang={lang} variant="sidebar" />
          <div className="flex items-center gap-2.5 px-2 py-2">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center text-xs font-bold shrink-0">
              {(currentUser?.name || 'A').slice(0, 1)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-900 truncate">
                {currentUser?.name}
              </div>
              <div className="text-[11px] text-slate-500 truncate">{roleLabel}</div>
            </div>
            <button
              onClick={logout}
              title={t('logout', lang)}
              className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col z-10 shadow-xl">
            <div className="px-4 h-16 flex items-center justify-between border-b border-slate-200">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={data.settings.logoDataUrl || brandEmblem}
                  alt={data.settings.businessName || 'DBM'}
                  onError={(e) => {
                    if (e.currentTarget.src !== brandEmblem) e.currentTarget.src = brandEmblem;
                  }}
                  className="w-9 h-9 rounded-lg object-contain bg-white border border-slate-200 p-0.5 shrink-0"
                />
                <span className="font-bold text-slate-900 text-sm truncate">
                  {lang === 'bn' ? data.settings.businessNameBn || t('appShort', lang) : data.settings.businessName || t('appShort', lang)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4">{renderSidebarLinks()}</nav>
            <div className="p-3 border-t border-slate-200 space-y-2">
              <PWAInstallButton lang={lang} variant="sidebar" />
              <div className="flex items-center justify-between pt-1">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">{currentUser?.name}</div>
                  <div className="text-[11px] text-slate-500">{roleLabel}</div>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {t('logout', lang)}
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 w-full">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 h-14 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center -ml-1 text-slate-600 hover:bg-slate-100 rounded-lg shrink-0 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <img
              src={data.settings.logoDataUrl || brandEmblem}
              alt={data.settings.businessName || 'DBM'}
              onError={(e) => {
                if (e.currentTarget.src !== brandEmblem) e.currentTarget.src = brandEmblem;
              }}
              className="lg:hidden w-7 h-7 rounded-md object-contain bg-white border border-slate-200 p-0.5 shrink-0"
            />
            <h1 className="text-[15px] sm:text-base lg:text-lg font-bold text-slate-900 truncate">
              {t(activeScreen, lang)}
            </h1>
          </div>

          <div className="flex items-center gap-2 lg:gap-3 shrink-0">
            {/* Connection & Sync Action */}
            <button
              onClick={syncNow}
              disabled={isSyncing}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={lang === 'bn' ? 'এখনই সিঙ্ক করুন' : 'Sync now'}
            >
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-600" />
              )}
              <span className="hidden sm:inline text-slate-700">
                {failedSyncCount > 0
                  ? `${t('sync_failed', lang)} (${formatNumber(failedSyncCount, lang)})`
                  : pendingSyncCount > 0
                  ? `${t('pending_sync', lang)} (${formatNumber(pendingSyncCount, lang)})`
                  : isOnline
                  ? t('synced', lang)
                  : t('offline', lang)}
              </span>
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isSyncing ? 'animate-spin' : ''}`} />
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setNotifOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[60px] sm:top-auto sm:mt-2 sm:w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-40 overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-900">
                        {lang === 'bn' ? 'সতর্কতা ও বিজ্ঞপ্তি' : 'Alerts & Notifications'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        {t('cancel', lang)}
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <div className="p-4 text-xs text-slate-500 text-center">
                          {lang === 'bn' ? 'কোনো নতুন বিজ্ঞপ্তি নেই' : 'No notifications'}
                        </div>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <button
                            type="button"
                            key={n.id}
                            onClick={() => markNotificationRead(n.id)}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                              n.read ? 'opacity-60' : 'bg-blue-50/40'
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" />
                              <div>
                                <div className="text-xs font-semibold text-slate-900">{n.title}</div>
                                <div className="text-xs text-slate-600 mt-0.5 leading-snug">{n.message}</div>
                              </div>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Quick Settings Access */}
            <button
              onClick={() => handleNav('settings')}
              className={`min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg transition-colors shrink-0 cursor-pointer ${
                activeScreen === 'settings'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
              title={t('settings', lang)}
              aria-label={t('settings', lang)}
            >
              <Settings className="w-4 h-4" />
            </button>

            {/* Language Switch */}
            <button
              onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'EN' : 'বাংলা'}</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-3 sm:p-4 lg:p-6 pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:pb-8 max-w-[1440px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-sm border-t border-slate-200 z-30 pb-safe">
        <div className="h-14 flex items-center justify-around px-1">
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            const shortLabels: Partial<Record<ScreenId, string>> = {
              dashboard: lang === 'bn' ? 'ড্যাশবোর্ড' : 'Home',
              new_sale: lang === 'bn' ? 'নতুন বিক্রয়' : 'Sale',
              dues: lang === 'bn' ? 'বাকি' : 'Dues',
              customers: lang === 'bn' ? 'কাস্টমার' : 'Customers',
            };
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 flex-1 min-w-0 h-full text-[10px] sm:text-[11px] transition-colors ${
                  active ? 'text-blue-700 font-semibold' : 'text-slate-500 font-medium'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate max-w-full px-0.5">{shortLabels[item.id] ?? t(item.id, lang)}</span>
              </button>
            );
          })}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 flex-1 min-w-0 h-full text-[10px] sm:text-[11px] text-slate-500 font-medium"
          >
            <Menu className="w-4 h-4 shrink-0" />
            <span className="truncate max-w-full px-0.5">{lang === 'bn' ? 'মেনু' : 'Menu'}</span>
          </button>
        </div>
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`no-print fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-sm z-50 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium shadow-lg border transition-all text-center sm:text-left ${
            toast.type === 'success'
              ? 'bg-slate-900 text-white border-slate-800'
              : toast.type === 'error'
              ? 'bg-red-700 text-white border-red-800'
              : 'bg-blue-700 text-white border-blue-800'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
};
