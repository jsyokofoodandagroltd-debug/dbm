import type { Language } from '../types/dbm';

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BANGLA_DIGITS[Number(d)]);
}

export function formatNumber(val: number, lang: Language, decimals = 0): string {
  const num = Number.isFinite(val) ? val : 0;
  const formatted = num.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return lang === 'bn' ? toBanglaDigits(formatted) : formatted;
}

export function formatBDT(val: number, lang: Language, showDecimals = false): string {
  return `৳ ${formatNumber(val, lang, showDecimals ? 2 : 0)}`;
}

export function formatDateDisplay(iso: string, lang: Language): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const monthsBn = [
    'জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
    'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে',
  ];
  const monthsEn = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const day = d.getDate();
  const month = lang === 'bn' ? monthsBn[d.getMonth()] : monthsEn[d.getMonth()];
  const year = d.getFullYear();
  return lang === 'bn'
    ? `${toBanglaDigits(day)} ${month} ${toBanglaDigits(year)}`
    : `${day} ${month} ${year}`;
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const LABELS: Record<string, { bn: string; en: string }> = {
  appName: { bn: 'ডিস্ট্রিবিউটর বিজনেস ম্যানেজমেন্ট', en: 'Distributor Business Management' },
  appShort: { bn: 'ডিবিএম (DBM)', en: 'DBM' },
  tagline: {
    bn: 'অফলাইন-ফার্স্ট অভ্যন্তরীণ ডিস্ট্রিবিউশন ব্যবস্থাপনা',
    en: 'Offline-first internal distribution management',
  },
  dashboard: { bn: 'ড্যাশবোর্ড', en: 'Dashboard' },
  products: { bn: 'পণ্যসমূহ', en: 'Products' },
  customers: { bn: 'দোকান/কাস্টমার', en: 'Customers' },
  sales: { bn: 'বিক্রয় তালিকা', en: 'Sales' },
  new_sale: { bn: 'নতুন বিক্রয়', en: 'New Sale' },
  dues: { bn: 'বাকি ও আদায়', en: 'Dues & Collection' },
  stock: { bn: 'স্টক ব্যবস্থাপনা', en: 'Stock' },
  purchases: { bn: 'ক্রয় (Purchase)', en: 'Purchases' },
  suppliers: { bn: 'সরবরাহকারী', en: 'Suppliers' },
  deliveries: { bn: 'ডেলিভারি', en: 'Deliveries' },
  expenses: { bn: 'খরচসমূহ', en: 'Expenses' },
  accounts: { bn: 'হিসাব ও ক্যাশবুক', en: 'Accounts' },
  reports: { bn: 'রিপোর্ট', en: 'Reports' },
  staff: { bn: 'স্টাফ ও হাজিরা', en: 'Staff' },
  settings: { bn: 'সেটিংস', en: 'Settings' },
  synced: { bn: 'সিঙ্ক সম্পন্ন', en: 'Synced' },
  pending_sync: { bn: 'সিঙ্ক অপেক্ষমাণ', en: 'Pending Sync' },
  sync_failed: { bn: 'সিঙ্ক ব্যর্থ', en: 'Sync Failed' },
  online: { bn: 'অনলাইন', en: 'Online' },
  offline: { bn: 'অফলাইন', en: 'Offline' },
  admin: { bn: 'অ্যাডমিন', en: 'Distributor Admin' },
  salesRole: { bn: 'সেলস স্টাফ', en: 'Sales Staff' },
  deliveryRole: { bn: 'ডেলিভারি ম্যান', en: 'Delivery Man' },
  logout: { bn: 'লগআউট', en: 'Sign Out' },
  save: { bn: 'সংরক্ষণ করুন', en: 'Save' },
  cancel: { bn: 'বাতিল', en: 'Cancel' },
  delete: { bn: 'মুছুন', en: 'Delete' },
  edit: { bn: 'সম্পাদনা', en: 'Edit' },
  search: { bn: 'খুঁজুন...', en: 'Search...' },
  printPdf: { bn: 'প্রিন্ট / PDF', en: 'Print / PDF' },
  exportExcel: { bn: 'এক্সেল এক্সপোর্ট', en: 'Export Excel' },
  cash: { bn: 'নগদ (Cash)', en: 'Cash' },
  bkash: { bn: 'বিকাশ (bKash)', en: 'bKash' },
  nagad: { bn: 'নগদ (Nagad)', en: 'Nagad' },
  bank: { bn: 'ব্যাংক', en: 'Bank' },
  verified: { bn: 'যাচাইকৃত', en: 'Verified' },
  pending_verification: { bn: 'যাচাই অপেক্ষমাণ', en: 'Pending Verification' },
  rejected: { bn: 'বাতিল', en: 'Rejected' },
  pending: { bn: 'অপেক্ষমাণ', en: 'Pending' },
  partial: { bn: 'আংশিক ডেলিভারি', en: 'Partial' },
  delivered: { bn: 'ডেলিভারি সম্পন্ন', en: 'Delivered' },
  failed: { bn: 'ব্যর্থ', en: 'Failed' },
  rent: { bn: 'দোকান/গোডাউন ভাড়া', en: 'Rent' },
  salary: { bn: 'বেতন', en: 'Salary' },
  transport: { bn: 'পরিবহন', en: 'Transport' },
  fuel: { bn: 'জ্বালানি', en: 'Fuel' },
  delivery: { bn: 'ডেলিভারি খরচ', en: 'Delivery Expense' },
  electricity: { bn: 'বিদ্যুৎ বিল', en: 'Electricity' },
  other: { bn: 'অন্যান্য', en: 'Other' },
};

export function t(key: string, lang: Language): string {
  return LABELS[key]?.[lang] ?? key;
}
