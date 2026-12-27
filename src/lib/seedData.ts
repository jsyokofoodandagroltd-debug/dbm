import type { Category, DBMDatabase, Product } from '../types/dbm';
import { DEFAULT_DISTRIBUTOR_ID } from './firebase';

export const PRODUCT_CATALOG_CATEGORIES: Category[] = [
  { id: 'cat-hand-towel', distributorId: DEFAULT_DISTRIBUTOR_ID, name: 'Hand Towel', nameBn: 'হ্যান্ড টাওয়েল' },
  { id: 'cat-toilet-tissue', distributorId: DEFAULT_DISTRIBUTOR_ID, name: 'Toilet Tissue', nameBn: 'টয়লেট টিস্যু' },
  { id: 'cat-facial-tissue', distributorId: DEFAULT_DISTRIBUTOR_ID, name: 'Facial Tissue', nameBn: 'ফেসিয়াল টিস্যু' },
  { id: 'cat-wallet-tissue', distributorId: DEFAULT_DISTRIBUTOR_ID, name: 'Wallet Tissue', nameBn: 'ওয়ালেট টিস্যু' },
  { id: 'cat-water', distributorId: DEFAULT_DISTRIBUTOR_ID, name: 'Drinking Water', nameBn: 'পানি' },
];

export function createInitialProducts(now = new Date().toISOString()): Product[] {
  const distId = DEFAULT_DISTRIBUTOR_ID;
  const rows: Omit<Product, 'distributorId' | 'openingStock' | 'currentStock' | 'lowStockThreshold' | 'batchNo' | 'expiryDate' | 'syncStatus' | 'updatedAt'>[] = [
    // Hand Towel & Restaurant / PN
    { id: 'prod-ht-150-auto', name: 'HT-150(Auto)', nameBn: 'HT-150(Auto)', sku: 'HT-150-AUTO', category: 'হ্যান্ড টাওয়েল', unit: 'প্যাক', cartonSize: 48, purchasePrice: 27.5, wholesalePrice: 32, retailPrice: 50 },
    { id: 'prod-ht-150-manual', name: 'HT-150(Manual)', nameBn: 'HT-150(Manual)', sku: 'HT-150-MAN', category: 'হ্যান্ড টাওয়েল', unit: 'প্যাক', cartonSize: 48, purchasePrice: 27.07, wholesalePrice: 31, retailPrice: 48 },
    { id: 'prod-ht-150-super', name: 'HT-150(Super)', nameBn: 'HT-150(Super)', sku: 'HT-150-SUP', category: 'হ্যান্ড টাওয়েল', unit: 'প্যাক', cartonSize: 48, purchasePrice: 25, wholesalePrice: 29, retailPrice: 45 },
    { id: 'prod-ht-140', name: 'HT-140', nameBn: 'HT-140', sku: 'HT-140', category: 'হ্যান্ড টাওয়েল', unit: 'প্যাক', cartonSize: 54, purchasePrice: 23.5, wholesalePrice: 27, retailPrice: 45 },
    { id: 'prod-ht-150-premium', name: 'HT-150(Premium)', nameBn: 'HT-150(Premium)', sku: 'HT-150-PRE', category: 'হ্যান্ড টাওয়েল', unit: 'প্যাক', cartonSize: 48, purchasePrice: 30, wholesalePrice: 35, retailPrice: 60 },
    { id: 'prod-ht-250-auto', name: 'HT-250(Auto)', nameBn: 'HT-250(Auto)', sku: 'HT-250-AUTO', category: 'হ্যান্ড টাওয়েল', unit: 'প্যাক', cartonSize: 36, purchasePrice: 54.52, wholesalePrice: 63, retailPrice: 100 },
    { id: 'prod-ht-250-manual', name: 'HT-250(Manual)', nameBn: 'HT-250(Manual)', sku: 'HT-250-MAN', category: 'হ্যান্ড টাওয়েল', unit: 'প্যাক', cartonSize: 36, purchasePrice: 49.95, wholesalePrice: 57, retailPrice: 100 },
    { id: 'prod-rest-auto', name: 'Restaurant(Auto)', nameBn: 'Restaurant(Auto)', sku: 'REST-AUTO', category: 'হ্যান্ড টাওয়েল', unit: 'প্যাক', cartonSize: 32, purchasePrice: 37.07, wholesalePrice: 43, retailPrice: 65 },
    { id: 'prod-pn-auto', name: 'PN(Auto)', nameBn: 'PN(Auto)', sku: 'PN-AUTO', category: 'হ্যান্ড টাওয়েল', unit: 'প্যাক', cartonSize: 32, purchasePrice: 42.88, wholesalePrice: 49, retailPrice: 80 },

    // Toilet Tissue (with free bonus offers)
    { id: 'prod-tt-gold-auto', name: 'Toilet Gold(Auto)', nameBn: 'Toilet Gold(Auto)', sku: 'TT-GOLD-AUTO', category: 'টয়লেট টিস্যু', unit: 'রোল', cartonSize: 72, purchasePrice: 19.91, wholesalePrice: 23, retailPrice: 35, freeOffer: '72+4 free' },
    { id: 'prod-tt-gold-lk', name: 'Toilet Gold(LK)', nameBn: 'Toilet Gold(LK)', sku: 'TT-GOLD-LK', category: 'টয়লেট টিস্যু', unit: 'রোল', cartonSize: 72, purchasePrice: 17.5, wholesalePrice: 20, retailPrice: 30, freeOffer: '72+4 free' },
    { id: 'prod-tt-pink-auto', name: 'Toilet Pink(Auto)', nameBn: 'Toilet Pink(Auto)', sku: 'TT-PINK-AUTO', category: 'টয়লেট টিস্যু', unit: 'রোল', cartonSize: 72, purchasePrice: 15, wholesalePrice: 17, retailPrice: 25, freeOffer: '72+6 free' },
    { id: 'prod-tt-white-auto', name: 'Toilet White(Auto)', nameBn: 'Toilet White(Auto)', sku: 'TT-WHITE-AUTO', category: 'টয়লেট টিস্যু', unit: 'রোল', cartonSize: 72, purchasePrice: 15.44, wholesalePrice: 18, retailPrice: 25, freeOffer: '72+6 free' },

    // Facial Tissue & Wallet Tissue
    { id: 'prod-facial-100', name: 'Facial-100', nameBn: 'Facial-100', sku: 'FAC-100', category: 'ফেসিয়াল টিস্যু', unit: 'বক্স', cartonSize: 48, purchasePrice: 43.29, wholesalePrice: 50, retailPrice: 70 },
    { id: 'prod-facial-120', name: 'Facial-120', nameBn: 'Facial-120', sku: 'FAC-120', category: 'ফেসিয়াল টিস্যু', unit: 'বক্স', cartonSize: 48, purchasePrice: 49.35, wholesalePrice: 57, retailPrice: 85 },
    { id: 'prod-facial-60', name: 'Facial-60', nameBn: 'Facial-60', sku: 'FAC-60', category: 'ফেসিয়াল টিস্যু', unit: 'বক্স', cartonSize: 72, purchasePrice: 34.63, wholesalePrice: 40, retailPrice: 60 },
    { id: 'prod-facial-30', name: 'Facial-30', nameBn: 'Facial-30', sku: 'FAC-30', category: 'ফেসিয়াল টিস্যু', unit: 'বক্স', cartonSize: 96, purchasePrice: 19.48, wholesalePrice: 22, retailPrice: 35 },
    { id: 'prod-wallet-tissue', name: 'Wallet Tissue', nameBn: 'Wallet Tissue', sku: 'WAL-TISS', category: 'ওয়ালেট টিস্যু', unit: 'প্যাক', cartonSize: 600, purchasePrice: 6.25, wholesalePrice: 7, retailPrice: 10 },

    // Drinking Water (TP blank in sheet -> left 0 to be set manually)
    { id: 'prod-water-500ml', name: 'Water 500ml', nameBn: 'Water 500ml', sku: 'WTR-500', category: 'পানি', unit: 'বোতল', cartonSize: 24, purchasePrice: 8.33, wholesalePrice: 0, retailPrice: 20, freeOffer: '14+1 free' },
    { id: 'prod-water-1000ml', name: 'Water 1000ml', nameBn: 'Water 1000ml', sku: 'WTR-1000', category: 'পানি', unit: 'বোতল', cartonSize: 12, purchasePrice: 15.07, wholesalePrice: 0, retailPrice: 30, freeOffer: '16+1 free' },
    { id: 'prod-water-2000ml', name: 'Water 2000ml', nameBn: 'Water 2000ml', sku: 'WTR-2000', category: 'পানি', unit: 'বোতল', cartonSize: 6, purchasePrice: 22.46, wholesalePrice: 0, retailPrice: 40, freeOffer: '20+1 free' },
  ];

  return rows.map((item) => ({
    ...item,
    distributorId: distId,
    openingStock: 0,
    currentStock: 0,
    lowStockThreshold: item.cartonSize,
    batchNo: '—',
    expiryDate: '',
    syncStatus: 'pending_sync',
    updatedAt: now,
  }));
}

/**
 * Returns a clean starter database with the user's real product price list
 * and zero demo customers, sales, payments, or expenses.
 */
export function createSeedDatabase(): DBMDatabase {
  const now = new Date().toISOString();
  const distId = DEFAULT_DISTRIBUTOR_ID;

  return {
    settings: {
      id: distId,
      businessName: 'Distributor Business Management',
      businessNameBn: 'ডিস্ট্রিবিউটর বিজনেস ম্যানেজমেন্ট',
      address: '',
      phone: '',
      email: 'jsyokofoodandagroltd@gmail.com',
      currency: 'BDT',
      invoicePrefix: 'DBM',
      invoiceFooter: 'ধন্যবাদ! বিক্রিত পণ্য ফেরত নেওয়ার সময় মূল চালান সাথে রাখুন।',
      bkashNumber: '',
      nagadNumber: '',
      bankAccount: '',
      printerPaperSize: 'A4',
      ownerUid: 'admin-default',
    },
    users: [
      {
        uid: 'admin-default',
        distributorId: distId,
        name: 'অ্যাডমিন',
        email: 'jsyokofoodandagroltd@gmail.com',
        phone: '',
        role: 'admin',
        status: 'active',
        salary: 0,
        dailySalesTarget: 0,
        collectionTarget: 0,
        createdAt: now,
        updatedAt: now,
      },
    ],
    categories: PRODUCT_CATALOG_CATEGORIES,
    products: createInitialProducts(now),
    customers: [],
    suppliers: [],
    sales: [],
    payments: [],
    customerLedger: [],
    supplierLedger: [],
    purchases: [],
    stockMovements: [],
    deliveries: [],
    expenses: [],
    returns: [],
    attendance: [],
    notifications: [],
    auditLogs: [],
    syncQueue: [],
  };
}
