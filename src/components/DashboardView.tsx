import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  ArrowUpRight,
  AlertTriangle,
  PlusCircle,
  Wallet,
  Truck,
  CheckCircle2,
  Clock,
  Receipt,
  Users,
  Package,
  Boxes,
  ShoppingBag,
  Factory,
  CreditCard,
  BookOpen,
  BarChart3,
  UserCog,
  Settings,
  TrendingUp,
} from 'lucide-react';
import { useDBM } from '../lib/dbmStore';
import { formatBDT, formatDateDisplay, formatNumber, t, todayISO } from '../lib/i18n';
import brandEmblem from '../assets/images/dbm_official_logo.png';
import { PWAInstallButton } from './PWAInstallButton';
import type { ScreenId, UserRole } from '../types/dbm';

interface DashboardViewProps {
  onNavigate: (screen: ScreenId) => void;
}

interface QuickMenuItem {
  id: ScreenId;
  icon: React.FC<{ className?: string }>;
  iconBg: string;
  roles: UserRole[];
  count?: number;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { data, lang, currentUser, pendingSyncCount, failedSyncCount } = useDBM();
  const today = todayISO();
  const monthPrefix = today.slice(0, 7);
  const role: UserRole = currentUser?.role || 'admin';

  const metrics = useMemo(() => {
    const todaySales = data.sales
      .filter((s) => s.date === today)
      .reduce((sum, s) => sum + s.netTotal, 0);
    const todaySalesCount = data.sales.filter((s) => s.date === today).length;
    const monthlySales = data.sales
      .filter((s) => s.date.startsWith(monthPrefix))
      .reduce((sum, s) => sum + s.netTotal, 0);
    const totalCollection = data.payments
      .filter((p) => p.partyType === 'customer' && p.verificationStatus === 'verified')
      .reduce((sum, p) => sum + p.amount, 0);
    const pendingMfsPayments = data.payments.filter(
      (p) => p.verificationStatus === 'pending_verification'
    );
    const pendingMfsTotal = pendingMfsPayments.reduce((s, p) => s + p.amount, 0);
    const totalDue = data.customers.reduce((sum, c) => sum + Math.max(0, c.currentDue), 0);
    const dueCustomerCount = data.customers.filter((c) => c.currentDue > 0).length;
    const stockValue = data.products.reduce(
      (sum, p) => sum + Math.max(0, p.currentStock) * p.purchasePrice,
      0
    );
    const todayExpenses = data.expenses
      .filter((e) => e.date === today)
      .reduce((sum, e) => sum + e.amount, 0);
    const totalExpenses = data.expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalCOGS = data.sales.reduce((sum, s) => sum + s.cogsTotal, 0);
    const totalNetSales = data.sales.reduce((sum, s) => sum + s.netTotal, 0);
    const grossProfit = totalNetSales - totalCOGS;
    const netProfit = grossProfit - totalExpenses;
    const pendingDeliveries = data.deliveries.filter(
      (d) => d.status === 'pending' || d.status === 'partial'
    );
    const lowStockProducts = data.products.filter((p) => p.currentStock <= p.lowStockThreshold);

    return {
      todaySales,
      todaySalesCount,
      monthlySales,
      totalCollection,
      pendingMfsPayments,
      pendingMfsTotal,
      totalDue,
      dueCustomerCount,
      stockValue,
      todayExpenses,
      totalExpenses,
      grossProfit,
      netProfit,
      pendingDeliveries,
      lowStockProducts,
    };
  }, [data, today, monthPrefix]);

  const chartData = useMemo(() => {
    const map = new Map<string, { date: string; sales: number; profit: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      map.set(iso, { date: iso.slice(5), sales: 0, profit: 0 });
    }
    data.sales.forEach((s) => {
      const entry = map.get(s.date);
      if (entry) {
        entry.sales += s.netTotal;
        entry.profit += s.grossProfit;
      }
    });
    return Array.from(map.values());
  }, [data.sales]);

  const primaryTopCards = [
    {
      label: lang === 'bn' ? 'আজকের বিক্রি' : "Today's Sales",
      value: formatBDT(metrics.todaySales, lang),
      sub:
        lang === 'bn'
          ? `${formatNumber(metrics.todaySalesCount, lang)}টি চালান · মাসিক ${formatBDT(metrics.monthlySales, lang)}`
          : `${metrics.todaySalesCount} invoices · Monthly ${formatBDT(metrics.monthlySales, lang)}`,
      accentBg: 'bg-blue-700 text-white border-blue-800',
      subText: 'text-blue-100',
      icon: TrendingUp,
      iconBg: 'bg-white/15 text-white',
      onClick: () => onNavigate('sales'),
    },
    {
      label: lang === 'bn' ? 'বাকি (মোট বকেয়া)' : 'Total Due',
      value: formatBDT(metrics.totalDue, lang),
      sub:
        lang === 'bn'
          ? `${formatNumber(metrics.dueCustomerCount, lang)}টি দোকানে বকেয়া রয়েছে`
          : `${metrics.dueCustomerCount} shops with due balance`,
      accentBg: 'bg-rose-700 text-white border-rose-800',
      subText: 'text-rose-100',
      icon: Wallet,
      iconBg: 'bg-white/15 text-white',
      onClick: () => onNavigate('dues'),
    },
    {
      label: lang === 'bn' ? 'খরচ' : 'Expenses',
      value: formatBDT(metrics.todayExpenses, lang),
      sub:
        lang === 'bn'
          ? `আজকের খরচ · সর্বমোট ${formatBDT(metrics.totalExpenses, lang)}`
          : `Today · Total ${formatBDT(metrics.totalExpenses, lang)}`,
      accentBg: 'bg-slate-900 text-white border-slate-950',
      subText: 'text-slate-300',
      icon: CreditCard,
      iconBg: 'bg-white/15 text-white',
      onClick: () => onNavigate('expenses'),
    },
  ];

  const allQuickMenuItems: QuickMenuItem[] = [
    { id: 'new_sale', icon: PlusCircle, iconBg: 'bg-blue-700', roles: ['admin', 'sales', 'delivery'] },
    { id: 'sales', icon: Receipt, iconBg: 'bg-indigo-700', roles: ['admin', 'sales', 'delivery'], count: data.sales.length },
    { id: 'dues', icon: Wallet, iconBg: 'bg-rose-700', roles: ['admin', 'sales', 'delivery'], count: metrics.pendingMfsPayments.length || undefined },
    { id: 'customers', icon: Users, iconBg: 'bg-teal-700', roles: ['admin', 'sales', 'delivery'], count: data.customers.length },
    { id: 'products', icon: Package, iconBg: 'bg-sky-700', roles: ['admin', 'sales', 'delivery'], count: data.products.length },
    { id: 'stock', icon: Boxes, iconBg: 'bg-cyan-700', roles: ['admin', 'sales', 'delivery'], count: metrics.lowStockProducts.length || undefined },
    { id: 'deliveries', icon: Truck, iconBg: 'bg-amber-600', roles: ['admin', 'sales', 'delivery'], count: metrics.pendingDeliveries.length || undefined },
    { id: 'purchases', icon: ShoppingBag, iconBg: 'bg-emerald-700', roles: ['admin', 'sales', 'delivery'] },
    { id: 'suppliers', icon: Factory, iconBg: 'bg-slate-700', roles: ['admin', 'sales', 'delivery'] },
    { id: 'expenses', icon: CreditCard, iconBg: 'bg-orange-600', roles: ['admin', 'sales', 'delivery'] },
    { id: 'accounts', icon: BookOpen, iconBg: 'bg-blue-900', roles: ['admin', 'sales', 'delivery'] },
    { id: 'reports', icon: BarChart3, iconBg: 'bg-violet-700', roles: ['admin', 'sales', 'delivery'] },
    { id: 'staff', icon: UserCog, iconBg: 'bg-slate-800', roles: ['admin', 'sales', 'delivery'] },
    { id: 'settings', icon: Settings, iconBg: 'bg-zinc-700', roles: ['admin', 'sales', 'delivery'] },
  ];
  const quickMenuItems = allQuickMenuItems.filter((item) => item.roles.includes(role));

  const secondaryKpis = [
    {
      label: lang === 'bn' ? 'মাসিক বিক্রয়' : 'Monthly Sales',
      value: formatBDT(metrics.monthlySales, lang),
      sub: lang === 'bn' ? 'চলতি মাসের মোট বিল' : 'Current month total',
      onClick: () => onNavigate('sales'),
    },
    {
      label: lang === 'bn' ? 'যাচাইকৃত আদায়' : 'Verified Collection',
      value: formatBDT(metrics.totalCollection, lang),
      sub:
        metrics.pendingMfsPayments.length > 0
          ? lang === 'bn'
            ? `অপেক্ষমাণ MFS: ${formatBDT(metrics.pendingMfsTotal, lang)}`
            : `Pending MFS: ${formatBDT(metrics.pendingMfsTotal, lang)}`
          : lang === 'bn'
          ? 'সব পেমেন্ট যাচাইকৃত'
          : 'All payments verified',
      onClick: () => onNavigate('dues'),
    },
    {
      label: lang === 'bn' ? 'বর্তমান স্টক মূল্য' : 'Current Stock Value',
      value: formatBDT(metrics.stockValue, lang),
      sub:
        metrics.lowStockProducts.length > 0
          ? lang === 'bn'
            ? `${formatNumber(metrics.lowStockProducts.length, lang)}টি পণ্য লো-স্টকে`
            : `${metrics.lowStockProducts.length} low-stock alerts`
          : lang === 'bn'
          ? 'স্টক স্বাভাবিক'
          : 'Stock levels normal',
      onClick: () => onNavigate('stock'),
    },
    {
      label: lang === 'bn' ? 'নিট মুনাফা (COGS বাদে)' : 'Estimated Net Profit',
      value: formatBDT(metrics.netProfit, lang),
      sub: lang === 'bn' ? `মোট লাভ: ${formatBDT(metrics.grossProfit, lang)}` : `Gross profit: ${formatBDT(metrics.grossProfit, lang)}`,
      onClick: () => onNavigate('accounts'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Sub-header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={data.settings.logoDataUrl || brandEmblem}
            alt={data.settings.businessName || 'DBM logo'}
            onError={(e) => {
              if (e.currentTarget.src !== brandEmblem) e.currentTarget.src = brandEmblem;
            }}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-contain bg-white border border-slate-200 p-1 shadow-xs shrink-0"
          />
          <div className="min-w-0">
            <h2 className="text-lg lg:text-xl font-bold text-slate-900 truncate">
              {lang === 'bn' ? `স্বাগতম, ${currentUser?.name}` : `Welcome, ${currentUser?.name}`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {formatDateDisplay(today, lang)} ·{' '}
              {lang === 'bn' ? data.settings.businessNameBn : data.settings.businessName}
              {pendingSyncCount > 0 || failedSyncCount > 0
                ? ` · ${lang === 'bn' ? `${formatNumber(pendingSyncCount + failedSyncCount, lang)}টি সিঙ্ক অপেক্ষমাণ` : `${pendingSyncCount + failedSyncCount} unsynced`}`
                : ''}
            </p>
          </div>
        </div>
        <PWAInstallButton lang={lang} variant="compact" />
      </div>

      {/* 1. Primary 3 Top Cards: আজকের বিক্রি, বাকি, খরচ */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:gap-4">
        {primaryTopCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              onClick={card.onClick}
              className={`text-left border rounded-2xl p-4 lg:p-5 transition-transform active:scale-[0.99] hover:opacity-95 cursor-pointer shadow-sm min-w-0 ${card.accentBg}`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-xs font-medium opacity-90 truncate">{card.label}</div>
                  <div className="text-2xl sm:text-xl lg:text-2xl xl:text-3xl font-bold mt-1.5 tabular-nums tracking-tight truncate">
                    {card.value}
                  </div>
                </div>
                <div className={`w-9 h-9 lg:w-10 lg:h-10 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
                  <Icon className="w-4 h-4 lg:w-5 lg:h-5" />
                </div>
              </div>
              <div className={`text-[11px] mt-2.5 truncate ${card.subText}`}>{card.sub}</div>
            </button>
          );
        })}
      </div>

      {/* 2. Deep Quick Menu Grid with Prominent Icons & Names */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            {lang === 'bn' ? 'সকল মেনু ও কার্যক্রম' : 'Quick Menu & Modules'}
          </h3>
          <span className="text-xs text-slate-500">
            {formatNumber(quickMenuItems.length, lang)} {lang === 'bn' ? 'টি মডিউল' : 'modules'}
          </span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-2 sm:gap-2.5 lg:gap-3">
          {quickMenuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className="group relative bg-white border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 rounded-2xl p-2.5 sm:p-3 lg:p-3.5 flex flex-col items-center justify-center text-center gap-1.5 sm:gap-2 transition-all active:scale-[0.98] shadow-xs cursor-pointer min-w-0"
              >
                {item.count !== undefined && item.count > 0 && (
                  <span className="absolute top-1.5 right-2 text-[10px] font-semibold text-slate-500 tabular-nums">
                    {formatNumber(item.count, lang)}
                  </span>
                )}
                <div
                  className={`w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 rounded-xl flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform shrink-0 ${item.iconBg}`}
                >
                  <Icon className="w-5 h-5 lg:w-6 lg:h-6" />
                </div>
                <span className="text-[11px] sm:text-xs font-semibold text-slate-800 group-hover:text-blue-800 leading-tight line-clamp-2 w-full">
                  {t(item.id, lang)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Secondary KPI Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 lg:gap-4">
        {secondaryKpis.map((card) => (
          <button
            key={card.label}
            onClick={card.onClick}
            className="text-left bg-white border border-slate-200 rounded-xl p-3 sm:p-4 hover:border-blue-300 transition-colors cursor-pointer min-w-0"
          >
            <div className="flex items-center justify-between gap-1.5 text-[11px] sm:text-xs text-slate-500">
              <span className="truncate">{card.label}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </div>
            <div className="text-base sm:text-lg lg:text-xl font-bold text-slate-900 mt-1.5 tabular-nums truncate">
              {card.value}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 truncate">{card.sub}</div>
          </button>
        ))}
      </div>

      {/* 4. Sales Chart & Alerts Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-4 lg:p-5 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900">
                {lang === 'bn' ? 'গত ৭ দিনের বিক্রয় ও মোট লাভ' : '7-Day Sales & Gross Profit'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'বিক্রয় রাজস্ব বনাম প্রকৃত লাভ (COGS বাদে)'
                  : 'Net sales revenue compared against gross profit (after COGS)'}
              </p>
            </div>
          </div>
          <div className="h-56 sm:h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="sales"
                  name={lang === 'bn' ? 'বিক্রয় (৳)' : 'Sales (৳)'}
                  fill="#1D4ED8"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="profit"
                  name={lang === 'bn' ? 'মোট লাভ (৳)' : 'Gross Profit (৳)'}
                  fill="#16A34A"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 lg:p-5 flex flex-col">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            {lang === 'bn' ? 'করণীয় ও সতর্কতা' : 'Action Queue & Alerts'}
          </h3>

          <div className="space-y-3 flex-1">
            {metrics.pendingMfsPayments.length > 0 && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                <div className="flex items-center justify-between text-xs font-semibold text-amber-900">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'MFS পেমেন্ট যাচাই অপেক্ষমাণ' : 'MFS Pending Verification'}
                  </span>
                  <span className="tabular-nums">{formatNumber(metrics.pendingMfsPayments.length, lang)}</span>
                </div>
                <p className="text-xs text-amber-800 mt-1">
                  {lang === 'bn'
                    ? `মোট ${formatBDT(metrics.pendingMfsTotal, lang)} — যাচাই না হওয়া পর্যন্ত বকেয়া কমবে না।`
                    : `${formatBDT(metrics.pendingMfsTotal, lang)} awaiting manual confirmation.`}
                </p>
                <button
                  onClick={() => onNavigate('dues')}
                  className="mt-2 text-xs font-semibold text-amber-900 underline cursor-pointer"
                >
                  {lang === 'bn' ? 'এখনই যাচাই করুন' : 'Review & Verify'}
                </button>
              </div>
            )}

            <div className="border-t border-slate-100 pt-3">
              <div className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                {lang === 'bn' ? 'লো-স্টক পণ্য' : 'Low Stock Products'}
              </div>
              {metrics.lowStockProducts.length === 0 ? (
                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {lang === 'bn' ? 'সব পণ্যের স্টক পর্যাপ্ত' : 'All stock levels healthy'}
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {metrics.lowStockProducts.slice(0, 5).map((p) => (
                    <li key={p.id} className="py-2 flex items-center justify-between text-xs gap-2">
                      <span className="text-slate-800 font-medium truncate">{p.nameBn}</span>
                      <span className="text-red-700 font-semibold tabular-nums whitespace-nowrap">
                        {formatNumber(p.currentStock, lang)} {p.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 5. Recent Sales Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 lg:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            {lang === 'bn' ? 'সাম্প্রতিক বিক্রয় চালান' : 'Recent Sales Invoices'}
          </h3>
          <button
            onClick={() => onNavigate('sales')}
            className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
          >
            {lang === 'bn' ? 'সব দেখুন' : 'View All'}
          </button>
        </div>
        {/* Mobile card list */}
        <div className="sm:hidden divide-y divide-slate-100">
          {data.sales.slice(0, 6).map((sale) => (
            <div key={sale.id} className="p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-slate-900">{sale.invoiceNo}</span>
                <span className="text-[11px] text-slate-500">{formatDateDisplay(sale.date, lang)}</span>
              </div>
              <div className="text-sm font-medium text-slate-800 truncate">{sale.customerName}</div>
              <div className="flex items-center justify-between gap-2 text-xs pt-0.5">
                <span className="font-bold tabular-nums text-slate-900">
                  {formatBDT(sale.netTotal, lang)}
                </span>
                <span className="tabular-nums text-red-700 font-medium">
                  {sale.dueAmount > 0 ? `${lang === 'bn' ? 'বাকি:' : 'Due:'} ${formatBDT(sale.dueAmount, lang)}` : lang === 'bn' ? 'পরিশোধিত' : 'Paid'}
                </span>
                <span className="text-[11px] text-slate-500">{t(sale.syncStatus, lang)}</span>
              </div>
            </div>
          ))}
          {data.sales.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-500">
              {lang === 'bn' ? 'এখনো কোনো বিক্রয় চালান নেই' : 'No sales invoices yet'}
            </div>
          )}
        </div>

        {/* Desktop / Tablet table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'চালান নং' : 'Invoice'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'দোকান' : 'Shop'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'মোট বিল' : 'Total'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'বাকি' : 'Due'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'সিঙ্ক' : 'Sync'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.sales.slice(0, 6).map((sale) => (
                <tr key={sale.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono font-medium text-slate-900 whitespace-nowrap">
                    {sale.invoiceNo}
                  </td>
                  <td className="py-2.5 px-4 text-slate-800">{sale.customerName}</td>
                  <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">
                    {formatDateDisplay(sale.date, lang)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                    {formatBDT(sale.netTotal, lang)}
                  </td>
                  <td className="py-2.5 px-4 text-right tabular-nums whitespace-nowrap text-red-700 font-medium">
                    {sale.dueAmount > 0 ? formatBDT(sale.dueAmount, lang) : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">
                    {t(sale.syncStatus, lang)}
                  </td>
                </tr>
              ))}
              {data.sales.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    {lang === 'bn' ? 'এখনো কোনো বিক্রয় চালান নেই' : 'No sales invoices yet'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
