import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  DEFAULT_DISTRIBUTOR_ID,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './firebase';
import { createInitialProducts, createSeedDatabase, PRODUCT_CATALOG_CATEGORIES } from './seedData';
import type {
  AttendanceRecord,
  AuditLog,
  Customer,
  DBMDatabase,
  Delivery,
  DeliveryStatus,
  DistributorSettings,
  Expense,
  ExpenseCategory,
  Language,
  Payment,
  PaymentMethod,
  Product,
  Purchase,
  PurchaseItem,
  ReturnRecord,
  Sale,
  SaleItem,
  StockMovement,
  StockMovementType,
  Supplier,
  SyncQueueItem,
  UserProfile,
  UserRole,
  VerificationStatus,
} from '../types/dbm';
import { todayISO } from './i18n';

const STORAGE_KEY = 'dbm_offline_database_v2_clean';
const LEGACY_STORAGE_KEY = 'dbm_offline_database_v1';
const PRODUCTS_IMPORT_FLAG = 'dbm_products_imported_20261207';
const LANG_KEY = 'dbm_language_pref';
const LOCAL_USER_KEY = 'dbm_active_local_user';

let idCounter = 0;

function genId(prefix: string): string {
  idCounter = (idCounter + 1) % 1_000_000;
  let rand = idCounter.toString(36).padStart(4, '0');
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(4);
    globalThis.crypto.getRandomValues(bytes);
    rand = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function safeGetStorage(key: string): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, value);
    }
  } catch (e) {
    console.warn('Local storage write skipped:', e);
  }
}

function safeRemoveStorage(key: string): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage removal errors in restricted browsers
  }
}

function loadDatabase(): DBMDatabase {
  try {
    // Clear legacy demo database cache once
    if (safeGetStorage(LEGACY_STORAGE_KEY)) {
      safeRemoveStorage(LEGACY_STORAGE_KEY);
    }
    const raw = safeGetStorage(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DBMDatabase;
      if (parsed && parsed.settings && Array.isArray(parsed.products)) {
        if (safeGetStorage(PRODUCTS_IMPORT_FLAG) !== 'done') {
          const existingSkus = new Set(parsed.products.map((p) => p.sku.toUpperCase()));
          const incomingProducts = createInitialProducts().filter(
            (p) => !existingSkus.has(p.sku.toUpperCase())
          );
          const existingCatIds = new Set(parsed.categories.map((c) => c.id));
          const mergedCategories = [
            ...PRODUCT_CATALOG_CATEGORIES.filter((c) => !existingCatIds.has(c.id)),
            ...parsed.categories,
          ];
          const merged: DBMDatabase = {
            ...parsed,
            categories: mergedCategories,
            products: [...parsed.products, ...incomingProducts],
          };
          safeSetStorage(PRODUCTS_IMPORT_FLAG, 'done');
          safeSetStorage(STORAGE_KEY, JSON.stringify(merged));
          return merged;
        }
        return parsed;
      }
    }
  } catch {
    // Fallback to clean starter database with product price list
  }
  safeSetStorage(PRODUCTS_IMPORT_FLAG, 'done');
  return createSeedDatabase();
}

function mergeById<T extends { id: string; syncStatus?: string }>(
  localList: T[],
  remoteList: T[]
): T[] {
  if (remoteList.length === 0) return localList;
  const map = new Map(localList.map((item) => [item.id, item]));
  for (const remote of remoteList) {
    if (!remote?.id) continue;
    const local = map.get(remote.id);
    if (!local || local.syncStatus !== 'pending_sync') {
      map.set(remote.id, { ...local, ...remote, syncStatus: 'synced' } as T);
    }
  }
  return Array.from(map.values());
}

async function safeGetDocs(collectionName: string) {
  try {
    return await getDocs(collection(db, collectionName));
  } catch {
    return null;
  }
}

export interface CreateSaleInput {
  customerId: string;
  items: {
    productId: string;
    qty: number;
    freeQty: number;
    unitPrice: number;
    discount: number;
  }[];
  overallDiscount: number;
  paidAmount: number;
  paymentMethod: PaymentMethod;
  trxId?: string;
  paymentReference?: string;
  assignDeliveryUid?: string;
  note?: string;
  date?: string;
}

export interface CreatePaymentInput {
  partyType: 'customer' | 'supplier';
  partyId: string;
  amount: number;
  method: PaymentMethod;
  trxId?: string;
  reference?: string;
  saleId?: string;
  note?: string;
  date?: string;
}

export interface CreatePurchaseInput {
  supplierId: string;
  items: { productId: string; qty: number; unitCost: number }[];
  paidAmount: number;
  paymentMethod: PaymentMethod;
  note?: string;
  date?: string;
}

interface DBMContextValue {
  data: DBMDatabase;
  lang: Language;
  setLang: (lang: Language) => void;
  isOnline: boolean;
  firebaseReady: boolean;
  firebaseConnected: boolean;
  firebaseUser: FirebaseUser | null;
  currentUser: UserProfile | null;
  isSyncing: boolean;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;

  // Auth
  authError: string | null;
  authErrorCode: string | null;
  clearAuthError: () => void;
  loginWithGoogle: () => Promise<void>;
  loginAsRoleProfile: (user: UserProfile) => void;
  logout: () => Promise<void>;

  // Sync
  syncNow: () => Promise<void>;
  retryFailedSyncs: () => Promise<void>;
  pendingSyncCount: number;
  failedSyncCount: number;

  // Mutations
  saveProduct: (prod: Partial<Product> & { name: string; sku: string; purchasePrice: number; wholesalePrice: number }) => Product;
  deleteProduct: (id: string) => void;
  saveCustomer: (cust: Partial<Customer> & { shopName: string; ownerName: string; mobile: string }) => Customer;
  deleteCustomer: (id: string) => void;
  saveSupplier: (sup: Partial<Supplier> & { name: string; company: string; mobile: string }) => Supplier;
  createSale: (input: CreateSaleInput) => { sale: Sale; creditWarning?: string } | { error: string };
  recordPayment: (input: CreatePaymentInput) => Payment | { error: string };
  verifyPayment: (paymentId: string, status: Exclude<VerificationStatus, 'pending_verification'>) => void;
  createPurchase: (input: CreatePurchaseInput) => Purchase | { error: string };
  adjustStock: (productId: string, type: StockMovementType, qtyDelta: number, reason: string) => void;
  recordReturn: (input: {
    returnType: 'sale_return' | 'purchase_return';
    referenceNo: string;
    partyId: string;
    productId: string;
    qty: number;
    amount: number;
    reason: string;
  }) => void;
  updateDelivery: (deliveryId: string, patch: {
    status: DeliveryStatus;
    deliveredQty: number;
    paymentCollected: number;
    deliveryExpense: number;
    proofNote?: string;
    assignedToUid?: string;
  }) => void;
  addExpense: (input: {
    category: ExpenseCategory;
    amount: number;
    paymentMethod: PaymentMethod;
    note: string;
    date?: string;
  }) => void;
  deleteExpense: (id: string) => void;
  saveStaff: (staff: Partial<UserProfile> & { name: string; email: string; role: UserRole }) => void;
  markAttendance: (staffUid: string, status: AttendanceRecord['status'], note?: string) => void;
  updateSettings: (settings: Partial<DistributorSettings>) => void;
  markNotificationRead: (id: string) => void;
  restoreBackup: (backup: DBMDatabase) => boolean;
  resetDemoData: () => void;
}

const DBMContext = createContext<DBMContextValue | null>(null);

export const DBMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<DBMDatabase>(() => loadDatabase());
  const [lang, setLangState] = useState<Language>(() => {
    const saved = safeGetStorage(LANG_KEY);
    return saved === 'en' ? 'en' : 'bn';
  });
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      const saved = safeGetStorage(LOCAL_USER_KEY);
      return saved ? (JSON.parse(saved) as UserProfile) : null;
    } catch {
      return null;
    }
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
    setAuthErrorCode(null);
  }, []);

  const formatAuthError = useCallback(
    (err: unknown): { code: string; message: string } => {
      const code =
        typeof err === 'object' && err !== null && 'code' in err && typeof (err as { code: unknown }).code === 'string'
          ? (err as { code: string }).code
          : 'auth/unknown';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      switch (code) {
        case 'auth/unauthorized-domain':
          return {
            code,
            message:
              lang === 'bn'
                ? `এই ডোমেইনটি (${host}) Firebase-এ অনুমোদিত নয়। Firebase Console → Authentication → Settings → Authorized domains-এ "${host}" যোগ করুন।`
                : `This domain (${host}) is not authorized in Firebase. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains.`,
          };
        case 'auth/popup-closed-by-user':
          return {
            code,
            message:
              lang === 'bn'
                ? 'লগইন পপআপটি বন্ধ করে দেওয়া হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
                : 'Sign-in popup was closed before completing. Please try again.',
          };
        case 'auth/cancelled-popup-request':
          return {
            code,
            message:
              lang === 'bn'
                ? 'অন্য একটি লগইন উইন্ডো খোলা থাকায় অনুরোধটি বাতিল হয়েছে। আবার ক্লিক করুন।'
                : 'Sign-in request was cancelled because another popup was opened. Please try again.',
          };
        case 'auth/network-request-failed':
          return {
            code,
            message:
              lang === 'bn'
                ? 'ইন্টারনেট সংযোগে সমস্যা হয়েছে। নেটওয়ার্ক যাচাই করে আবার চেষ্টা করুন।'
                : 'Network error during sign-in. Check your connection and try again.',
          };
        case 'auth/operation-not-allowed':
          return {
            code,
            message:
              lang === 'bn'
                ? 'Firebase-এ Google Sign-In চালু নেই। Firebase Console → Authentication → Sign-in method থেকে Google চালু করুন।'
                : 'Google Sign-In is disabled in Firebase. Enable it under Authentication → Sign-in method.',
          };
        case 'auth/popup-blocked':
          return {
            code,
            message:
              lang === 'bn'
                ? 'ব্রাউজার পপআপ ব্লক করেছে। রিডাইরেক্টের মাধ্যমে লগইন করার চেষ্টা করা হচ্ছে।'
                : 'Browser blocked the popup. Trying redirect sign-in instead.',
          };
        default:
          return {
            code,
            message:
              err instanceof Error
                ? err.message
                : lang === 'bn'
                ? 'Google লগইন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।'
                : 'Google Sign-In failed. Please try again.',
          };
      }
    },
    [lang]
  );

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  // Persist locally on every state change (offline-first durability)
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    } catch (e) {
      console.error('Local persistence failed:', e);
    }
  }, [data]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    safeSetStorage(LANG_KEY, next);
  }, []);

  // Online / Offline listener
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      showToast(lang === 'bn' ? 'ইন্টারনেট সংযোগ পাওয়া গেছে — সিঙ্ক প্রস্তুত' : 'Back online — ready to sync', 'info');
    };
    const onOffline = () => {
      setIsOnline(false);
      showToast(lang === 'bn' ? 'অফলাইন মোড চালু — ডেটা লোকালি সংরক্ষিত হবে' : 'Offline mode active — saving locally', 'info');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [lang, showToast]);

  // Firebase Auth & connection probe
  useEffect(() => {
    try {
      getRedirectResult(auth).catch((err) => {
        const formatted = formatAuthError(err);
        if (formatted.code !== 'auth/null-user') {
          setAuthErrorCode(formatted.code);
          setAuthError(formatted.message);
        }
      });
    } catch {
      // Ignore redirect probe errors in restricted browsers
    }

    const unsub = onAuthStateChanged(auth, (fbUser) => {
      try {
        setFirebaseUser(fbUser);
        setFirebaseReady(true);
        if (fbUser) {
          setAuthError(null);
          setAuthErrorCode(null);
          const matched = data.users.find(
            (u) => u.uid === fbUser.uid || u.email.toLowerCase() === fbUser.email?.toLowerCase()
          );
          const resolved: UserProfile = matched
            ? { ...matched, uid: fbUser.uid, role: 'admin', status: matched.status || 'active' }
            : {
                uid: fbUser.uid,
                distributorId: DEFAULT_DISTRIBUTOR_ID,
                name: fbUser.displayName || fbUser.email || 'Authorized Distributor',
                email: fbUser.email || '',
                phone: '',
                role: 'admin',
                status: 'active',
                salary: 0,
                dailySalesTarget: 0,
                collectionTarget: 0,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              };
          setCurrentUser(resolved);
          safeSetStorage(LOCAL_USER_KEY, JSON.stringify(resolved));
          testConnection().then((ok) => {
            setFirebaseConnected(ok);
            if (ok) {
              // Ensure the signed-in distributor has an active profile doc in Firestore
              setDoc(
                doc(db, 'users', fbUser.uid),
                JSON.parse(JSON.stringify(resolved)),
                { merge: true }
              ).catch(() => {
                // Non-fatal if profile write is deferred
              });
              // Pull shared distributor logo/settings, product photos, and customer photos
              (async () => {
                try {
                  const [
                    distSnap,
                    prodSnap,
                    custSnap,
                    supSnap,
                    saleSnap,
                    paySnap,
                    purSnap,
                    moveSnap,
                    delSnap,
                    expSnap,
                    retSnap,
                    attSnap,
                  ] = await Promise.all([
                    getDoc(doc(db, 'distributors', DEFAULT_DISTRIBUTOR_ID)).catch(() => null),
                    safeGetDocs('products'),
                    safeGetDocs('customers'),
                    safeGetDocs('suppliers'),
                    safeGetDocs('sales'),
                    safeGetDocs('payments'),
                    safeGetDocs('purchases'),
                    safeGetDocs('stock_movements'),
                    safeGetDocs('deliveries'),
                    safeGetDocs('expenses'),
                    safeGetDocs('returns'),
                    safeGetDocs('attendance'),
                  ]);
                  const remoteSettings =
                    distSnap && distSnap.exists()
                      ? (distSnap.data() as Partial<DistributorSettings>)
                      : null;
                  const remoteProducts = prodSnap ? prodSnap.docs.map((d) => d.data() as Partial<Product>) : [];
                  const remoteCustomers = custSnap ? custSnap.docs.map((d) => d.data() as Partial<Customer>) : [];
                  const remoteSuppliers = supSnap ? supSnap.docs.map((d) => d.data() as Supplier) : [];
                  const remoteSales = saleSnap ? saleSnap.docs.map((d) => d.data() as Sale) : [];
                  const remotePayments = paySnap ? paySnap.docs.map((d) => d.data() as Payment) : [];
                  const remotePurchases = purSnap ? purSnap.docs.map((d) => d.data() as Purchase) : [];
                  const remoteMoves = moveSnap ? moveSnap.docs.map((d) => d.data() as StockMovement) : [];
                  const remoteDeliveries = delSnap ? delSnap.docs.map((d) => d.data() as Delivery) : [];
                  const remoteExpenses = expSnap ? expSnap.docs.map((d) => d.data() as Expense) : [];
                  const remoteReturns = retSnap ? retSnap.docs.map((d) => d.data() as ReturnRecord) : [];
                  const remoteAttendance = attSnap ? attSnap.docs.map((d) => d.data() as AttendanceRecord) : [];

                  const hasAnyRemote =
                    Boolean(remoteSettings) ||
                    remoteProducts.length > 0 ||
                    remoteCustomers.length > 0 ||
                    remoteSuppliers.length > 0 ||
                    remoteSales.length > 0 ||
                    remotePayments.length > 0 ||
                    remotePurchases.length > 0 ||
                    remoteMoves.length > 0 ||
                    remoteDeliveries.length > 0 ||
                    remoteExpenses.length > 0 ||
                    remoteReturns.length > 0 ||
                    remoteAttendance.length > 0;

                  if (hasAnyRemote) {
                    setData((prev) => {
                      const nextSettings: DistributorSettings = remoteSettings
                        ? {
                            ...prev.settings,
                            ...remoteSettings,
                            businessName: remoteSettings.businessName || prev.settings.businessName,
                            businessNameBn: remoteSettings.businessNameBn || prev.settings.businessNameBn,
                            address: remoteSettings.address ?? prev.settings.address,
                            phone: remoteSettings.phone ?? prev.settings.phone,
                            email: remoteSettings.email ?? prev.settings.email,
                            bkashNumber: remoteSettings.bkashNumber ?? prev.settings.bkashNumber,
                            nagadNumber: remoteSettings.nagadNumber ?? prev.settings.nagadNumber,
                            bankAccount: remoteSettings.bankAccount ?? prev.settings.bankAccount,
                            invoiceFooter: remoteSettings.invoiceFooter ?? prev.settings.invoiceFooter,
                            invoicePrefix: remoteSettings.invoicePrefix || prev.settings.invoicePrefix,
                            ownerUid: remoteSettings.ownerUid || prev.settings.ownerUid,
                            logoDataUrl:
                              remoteSettings.logoDataUrl !== undefined
                                ? remoteSettings.logoDataUrl
                                : prev.settings.logoDataUrl,
                          }
                        : prev.settings;

                      const pendingDeleteProductIds = new Set(
                        prev.syncQueue
                          .filter(
                            (q) =>
                              q.collection === 'products' &&
                              q.operation === 'delete' &&
                              q.status !== 'synced'
                          )
                          .map((q) => q.docId)
                      );
                      const prodMap = new Map(prev.products.map((p) => [p.id, p]));
                      for (const delId of pendingDeleteProductIds) {
                        prodMap.delete(delId);
                      }
                      for (const rp of remoteProducts) {
                        if (!rp?.id || pendingDeleteProductIds.has(rp.id)) continue;
                        const local = prodMap.get(rp.id);
                        const safeProduct: Product = {
                          id: rp.id,
                          distributorId: rp.distributorId || local?.distributorId || prev.settings.id,
                          name: rp.name || local?.name || rp.nameBn || 'Unnamed Product',
                          nameBn: rp.nameBn || local?.nameBn || rp.name || 'পণ্য',
                          sku: rp.sku || local?.sku || rp.id,
                          category: rp.category || local?.category || 'অন্যান্য',
                          unit: rp.unit || local?.unit || 'পিস',
                          cartonSize: Number(rp.cartonSize ?? local?.cartonSize ?? 1) || 1,
                          purchasePrice: Number(rp.purchasePrice ?? local?.purchasePrice ?? 0) || 0,
                          wholesalePrice: Number(rp.wholesalePrice ?? local?.wholesalePrice ?? 0) || 0,
                          retailPrice: Number(rp.retailPrice ?? local?.retailPrice ?? 0) || 0,
                          openingStock: Number(rp.openingStock ?? local?.openingStock ?? 0) || 0,
                          currentStock: Number(rp.currentStock ?? local?.currentStock ?? 0) || 0,
                          lowStockThreshold: Number(rp.lowStockThreshold ?? local?.lowStockThreshold ?? 10) || 10,
                          batchNo: rp.batchNo || local?.batchNo || '—',
                          expiryDate: rp.expiryDate || local?.expiryDate || '',
                          freeOffer: rp.freeOffer ?? local?.freeOffer,
                          imageUrl: rp.imageUrl !== undefined ? rp.imageUrl : local?.imageUrl,
                          syncStatus: 'synced',
                          updatedAt: rp.updatedAt || local?.updatedAt || new Date().toISOString(),
                        };
                        if (!local || local.syncStatus !== 'pending_sync') {
                          prodMap.set(rp.id, safeProduct);
                        } else if (local.imageUrl === undefined && rp.imageUrl) {
                          prodMap.set(rp.id, { ...local, imageUrl: rp.imageUrl });
                        }
                      }

                      const custMap = new Map(prev.customers.map((c) => [c.id, c]));
                      for (const rc of remoteCustomers) {
                        if (!rc?.id) continue;
                        const local = custMap.get(rc.id);
                        const nowIso = new Date().toISOString();
                        const safeCustomer: Customer = {
                          id: rc.id,
                          distributorId: rc.distributorId || local?.distributorId || prev.settings.id,
                          shopName: rc.shopName || local?.shopName || rc.ownerName || 'কাস্টমার',
                          ownerName: rc.ownerName || local?.ownerName || rc.shopName || '',
                          mobile: rc.mobile || local?.mobile || '',
                          address: rc.address || local?.address || '',
                          area: rc.area || local?.area || '',
                          category: rc.category || local?.category || 'Wholesale',
                          creditLimit: Number(rc.creditLimit ?? local?.creditLimit ?? 0) || 0,
                          previousDue: Number(rc.previousDue ?? local?.previousDue ?? 0) || 0,
                          currentDue: Number(rc.currentDue ?? local?.currentDue ?? 0) || 0,
                          photoUrl: rc.photoUrl || local?.photoUrl,
                          syncStatus: 'synced',
                          createdAt: rc.createdAt || local?.createdAt || nowIso,
                          updatedAt: rc.updatedAt || local?.updatedAt || nowIso,
                        };
                        if (!local || local.syncStatus !== 'pending_sync') {
                          custMap.set(rc.id, safeCustomer);
                        } else if (!local.photoUrl && rc.photoUrl) {
                          custMap.set(rc.id, { ...local, photoUrl: rc.photoUrl });
                        }
                      }

                      return {
                        ...prev,
                        settings: nextSettings,
                        products: Array.from(prodMap.values()),
                        customers: Array.from(custMap.values()),
                        suppliers: mergeById(prev.suppliers, remoteSuppliers),
                        sales: mergeById(prev.sales, remoteSales.filter((s) => Array.isArray(s.items))),
                        payments: mergeById(prev.payments, remotePayments),
                        purchases: mergeById(prev.purchases, remotePurchases.filter((p) => Array.isArray(p.items))),
                        stockMovements: mergeById(prev.stockMovements, remoteMoves),
                        deliveries: mergeById(prev.deliveries, remoteDeliveries),
                        expenses: mergeById(prev.expenses, remoteExpenses),
                        returns: mergeById(prev.returns, remoteReturns),
                        attendance: mergeById(prev.attendance, remoteAttendance),
                      };
                    });
                  }
                } catch (err) {
                  console.warn('Cloud catalog pull skipped:', err);
                }
              })();
            }
          });
        }
      } catch (err) {
        console.warn('Auth state handler error:', err);
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enqueueSync = useCallback(
    (
      prev: DBMDatabase,
      collection: string,
      docId: string,
      operation: 'set' | 'update' | 'delete',
      payload: Record<string, unknown>,
      idempotencyKey?: string
    ): SyncQueueItem[] => {
      const key = idempotencyKey || `${collection}-${docId}-${Date.now()}`;
      if (prev.syncQueue.some((q) => q.idempotencyKey === key)) {
        return prev.syncQueue;
      }
      const item: SyncQueueItem = {
        id: genId('sync'),
        idempotencyKey: key,
        collection,
        docId,
        operation,
        payload,
        status: 'pending_sync',
        attempts: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return [item, ...prev.syncQueue];
    },
    []
  );

  const appendAudit = useCallback(
    (prev: DBMDatabase, action: string, entityType: string, entityId: string, summary: string): AuditLog[] => {
      const entry: AuditLog = {
        id: genId('aud'),
        distributorId: prev.settings.id,
        actorUid: currentUser?.uid || 'local-user',
        actorName: currentUser?.name || 'System',
        action,
        entityType,
        entityId,
        summary,
        createdAt: new Date().toISOString(),
      };
      return [entry, ...prev.auditLogs].slice(0, 200);
    },
    [currentUser]
  );

  // Sync queue processor (real Firestore writes when authenticated & online)
  const syncNow = useCallback(async () => {
    if (isSyncing) return;
    if (!isOnline) {
      showToast(lang === 'bn' ? 'অফলাইন অবস্থায় সিঙ্ক সম্ভব নয়' : 'Cannot sync while offline', 'error');
      return;
    }
    // syncQueue is stored newest-first; replay oldest-first so edits/deletes never revert
    const queueItems = data.syncQueue
      .filter((q) => q.status === 'pending_sync' || q.status === 'sync_failed')
      .slice()
      .reverse();
    if (queueItems.length === 0) {
      showToast(lang === 'bn' ? 'সব তথ্য ইতিমধ্যে সিঙ্ক করা আছে' : 'All records are already synced', 'info');
      return;
    }
    if (!firebaseUser) {
      showToast(
        lang === 'bn'
          ? 'ক্লাউড সিঙ্কের জন্য Google লগইন করুন; আপনার সব ডেটা নিরাপদে লোকালি সংরক্ষিত আছে।'
          : 'Sign in with Google to push pending records to Cloud Firestore. All records are safely stored locally.',
        'info'
      );
      return;
    }

    setIsSyncing(true);
    let syncedCount = 0;
    let failedCount = 0;
    const syncedDocIds = new Set<string>();
    const updatedQueueItems = new Map<string, SyncQueueItem>();

    try {
      for (const item of queueItems) {
        try {
          if (item.operation === 'delete') {
            await deleteDoc(doc(db, item.collection, item.docId));
          } else {
            // Remove undefined fields; keep compressed image data URLs within safe Firestore doc size
            const cleanPayload = JSON.parse(JSON.stringify(item.payload));
            if (typeof cleanPayload.imageUrl === 'string' && cleanPayload.imageUrl.length > 250_000) {
              delete cleanPayload.imageUrl;
            }
            if (typeof cleanPayload.photoUrl === 'string' && cleanPayload.photoUrl.length > 250_000) {
              delete cleanPayload.photoUrl;
            }
            if (typeof cleanPayload.logoDataUrl === 'string' && cleanPayload.logoDataUrl.length > 250_000) {
              delete cleanPayload.logoDataUrl;
            }
            if (item.operation === 'update') {
              await updateDoc(doc(db, item.collection, item.docId), cleanPayload);
            } else {
              await setDoc(doc(db, item.collection, item.docId), cleanPayload, { merge: true });
            }
          }
          updatedQueueItems.set(item.id, {
            ...item,
            status: 'synced',
            attempts: item.attempts + 1,
            lastError: undefined,
            updatedAt: new Date().toISOString(),
          });
          syncedDocIds.add(`${item.collection}:${item.docId}`);
          syncedCount++;
        } catch (err) {
          const info = handleFirestoreError(err, OperationType.WRITE, `${item.collection}/${item.docId}`);
          updatedQueueItems.set(item.id, {
            ...item,
            status: 'sync_failed',
            attempts: item.attempts + 1,
            lastError: info.error,
            updatedAt: new Date().toISOString(),
          });
          failedCount++;
        }
      }

      setData((prev) => ({
        ...prev,
        syncQueue: prev.syncQueue.map((q) => updatedQueueItems.get(q.id) ?? q),
        products: prev.products.map((p) =>
          syncedDocIds.has(`products:${p.id}`) ? { ...p, syncStatus: 'synced' } : p
        ),
        customers: prev.customers.map((c) =>
          syncedDocIds.has(`customers:${c.id}`) ? { ...c, syncStatus: 'synced' } : c
        ),
        sales: prev.sales.map((s) =>
          syncedDocIds.has(`sales:${s.id}`) ? { ...s, syncStatus: 'synced' } : s
        ),
        payments: prev.payments.map((p) =>
          syncedDocIds.has(`payments:${p.id}`) ? { ...p, syncStatus: 'synced' } : p
        ),
        deliveries: prev.deliveries.map((d) =>
          syncedDocIds.has(`deliveries:${d.id}`) ? { ...d, syncStatus: 'synced' } : d
        ),
        expenses: prev.expenses.map((e) =>
          syncedDocIds.has(`expenses:${e.id}`) ? { ...e, syncStatus: 'synced' } : e
        ),
      }));
    } finally {
      setIsSyncing(false);
    }

    if (failedCount > 0) {
      showToast(
        lang === 'bn'
          ? `${syncedCount}টি সিঙ্ক হয়েছে, ${failedCount}টি ব্যর্থ (পুনরায় চেষ্টা করুন)`
          : `${syncedCount} synced, ${failedCount} failed (kept safely in queue)`,
        'error'
      );
    } else {
      showToast(
        lang === 'bn' ? `${syncedCount}টি রেকর্ড ক্লাউডে সিঙ্ক সম্পন্ন` : `${syncedCount} records synced to cloud`,
        'success'
      );
    }
  }, [data.syncQueue, firebaseUser, isOnline, isSyncing, lang, showToast]);

  const retryFailedSyncs = useCallback(async () => {
    setData((prev) => ({
      ...prev,
      syncQueue: prev.syncQueue.map((q) =>
        q.status === 'sync_failed' ? { ...q, status: 'pending_sync' } : q
      ),
    }));
    await syncNow();
  }, [syncNow]);

  // Auth actions
  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast(lang === 'bn' ? 'সফলভাবে লগইন হয়েছে' : 'Signed in successfully', 'success');
    } catch (err) {
      const formatted = formatAuthError(err);
      if (formatted.code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          const rf = formatAuthError(redirectErr);
          setAuthErrorCode(rf.code);
          setAuthError(rf.message);
          showToast(rf.message, 'error');
          return;
        }
      }
      setAuthErrorCode(formatted.code);
      setAuthError(formatted.message);
      showToast(formatted.message, 'error');
    }
  }, [formatAuthError, lang, showToast]);

  const loginAsRoleProfile = useCallback(
    (user: UserProfile) => {
      setCurrentUser(user);
      safeSetStorage(LOCAL_USER_KEY, JSON.stringify(user));
      showToast(
        lang === 'bn' ? `${user.name} হিসেবে প্রবেশ করেছেন` : `Signed in as ${user.name}`,
        'success'
      );
    },
    [lang, showToast]
  );

  const logout = useCallback(async () => {
    try {
      if (auth.currentUser) {
        await signOut(auth);
      }
    } catch {
      // Ignore signout error in offline mode
    }
    setCurrentUser(null);
    safeRemoveStorage(LOCAL_USER_KEY);
  }, []);

  // --- PRODUCTS ---
  const saveProduct = useCallback(
    (input: Partial<Product> & { name: string; sku: string; purchasePrice: number; wholesalePrice: number }) => {
      const now = new Date().toISOString();
      const id = (input.id || genId('prod')).slice(0, 64);
      const isEdit = Boolean(input.id);
      const trimmedName = (input.name || input.nameBn || 'Product').trim().slice(0, 160);
      const trimmedNameBn = (input.nameBn || trimmedName).trim().slice(0, 160);
      const trimmedSku = input.sku.trim().toUpperCase().slice(0, 64);
      const queueKey = `products-${id}-${Date.now()}`;
      const product: Product = {
        id,
        distributorId: data.settings.id.slice(0, 64),
        name: trimmedName,
        nameBn: trimmedNameBn,
        sku: trimmedSku,
        category: (input.category || 'অন্যান্য').trim(),
        unit: (input.unit || 'পিস').trim(),
        cartonSize: Math.max(1, Number(input.cartonSize) || 1),
        purchasePrice: Math.max(0, Number(input.purchasePrice) || 0),
        wholesalePrice: Math.max(0, Number(input.wholesalePrice) || 0),
        retailPrice: Math.max(0, Number(input.retailPrice) || Number(input.wholesalePrice) || 0),
        openingStock: Math.max(0, Number(input.openingStock) || 0),
        currentStock: isEdit
          ? Number(input.currentStock ?? 0)
          : Math.max(0, Number(input.openingStock ?? input.currentStock ?? 0)),
        lowStockThreshold: Math.max(0, Number(input.lowStockThreshold) || 10),
        batchNo: (input.batchNo || 'B-001').trim(),
        expiryDate: input.expiryDate || '',
        freeOffer: input.freeOffer?.trim() || '',
        imageUrl: input.imageUrl !== undefined ? input.imageUrl : '',
        syncStatus: 'pending_sync',
        updatedAt: now,
      };

      setData((prev) => {
        const products = isEdit
          ? prev.products.map((p) => (p.id === id ? product : p))
          : [product, ...prev.products];
        const stockMovements =
          !isEdit && product.openingStock > 0
            ? [
                {
                  id: genId('stm'),
                  distributorId: prev.settings.id,
                  productId: id,
                  productName: product.nameBn,
                  type: 'opening' as StockMovementType,
                  quantityDelta: product.openingStock,
                  stockAfter: product.openingStock,
                  referenceId: product.sku,
                  reason: 'প্রারম্ভিক স্টক (Opening Stock)',
                  actorName: currentUser?.name || 'Admin',
                  date: todayISO(),
                  createdAt: now,
                },
                ...prev.stockMovements,
              ]
            : prev.stockMovements;
        return {
          ...prev,
          products,
          stockMovements,
          auditLogs: appendAudit(
            prev,
            isEdit ? 'PRODUCT_UPDATE' : 'PRODUCT_CREATE',
            'product',
            id,
            `${product.nameBn} (${product.sku})`
          ),
          syncQueue: enqueueSync(
            prev,
            'products',
            id,
            'set',
            product as unknown as Record<string, unknown>,
            queueKey
          ),
        };
      });

      if (isOnline && firebaseUser) {
        const cleanPayload = JSON.parse(JSON.stringify(product));
        if (typeof cleanPayload.imageUrl === 'string' && cleanPayload.imageUrl.length > 250_000) {
          delete cleanPayload.imageUrl;
        }
        setDoc(doc(db, 'products', id), cleanPayload, { merge: true })
          .then(() => {
            setData((prev) => ({
              ...prev,
              products: prev.products.map((p) => (p.id === id ? { ...p, syncStatus: 'synced' } : p)),
              syncQueue: prev.syncQueue.map((q) =>
                q.idempotencyKey === queueKey ? { ...q, status: 'synced', attempts: q.attempts + 1, lastError: undefined } : q
              ),
            }));
          })
          .catch((err) => {
            const info = handleFirestoreError(err, OperationType.WRITE, `products/${id}`);
            setData((prev) => ({
              ...prev,
              syncQueue: prev.syncQueue.map((q) =>
                q.idempotencyKey === queueKey ? { ...q, status: 'sync_failed', attempts: q.attempts + 1, lastError: info.error } : q
              ),
            }));
          });
      }

      showToast(lang === 'bn' ? 'পণ্য সংরক্ষিত হয়েছে' : 'Product saved', 'success');
      return product;
    },
    [appendAudit, currentUser, data.settings.id, enqueueSync, firebaseUser, isOnline, lang, showToast]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      if (!currentUser) {
        showToast(lang === 'bn' ? 'পণ্য মুছতে প্রথমে লগইন করুন' : 'Sign in to delete products', 'error');
        return;
      }
      const queueKey = `products-del-${id}-${Date.now()}`;
      setData((prev) => {
        const target = prev.products.find((p) => p.id === id);
        // Drop older unsynced writes for this product so a queued save can never resurrect it
        const prunedQueue = prev.syncQueue.filter(
          (q) => !(q.collection === 'products' && q.docId === id && q.operation !== 'delete' && q.status !== 'synced')
        );
        return {
          ...prev,
          products: prev.products.filter((p) => p.id !== id),
          auditLogs: appendAudit(prev, 'PRODUCT_DELETE', 'product', id, target?.nameBn || id),
          syncQueue: enqueueSync(
            { ...prev, syncQueue: prunedQueue },
            'products',
            id,
            'delete',
            { id },
            queueKey
          ),
        };
      });

      if (isOnline && firebaseUser) {
        deleteDoc(doc(db, 'products', id))
          .then(() => {
            setData((prev) => ({
              ...prev,
              syncQueue: prev.syncQueue.map((q) =>
                q.idempotencyKey === queueKey ? { ...q, status: 'synced', attempts: q.attempts + 1, lastError: undefined } : q
              ),
            }));
          })
          .catch((err) => {
            const info = handleFirestoreError(err, OperationType.DELETE, `products/${id}`);
            setData((prev) => ({
              ...prev,
              syncQueue: prev.syncQueue.map((q) =>
                q.idempotencyKey === queueKey ? { ...q, status: 'sync_failed', attempts: q.attempts + 1, lastError: info.error } : q
              ),
            }));
          });
      }

      showToast(lang === 'bn' ? 'পণ্য মুছে ফেলা হয়েছে' : 'Product removed', 'info');
    },
    [appendAudit, currentUser, enqueueSync, firebaseUser, isOnline, lang, showToast]
  );

  // --- CUSTOMERS ---
  const saveCustomer = useCallback(
    (input: Partial<Customer> & { shopName: string; ownerName: string; mobile: string }) => {
      const now = new Date().toISOString();
      const id = input.id || genId('cust');
      const isEdit = Boolean(input.id);
      const prevDue = Number(input.previousDue) || 0;
      const customer: Customer = {
        id,
        distributorId: data.settings.id,
        shopName: input.shopName.trim(),
        ownerName: input.ownerName.trim(),
        mobile: input.mobile.trim(),
        address: input.address?.trim() || '',
        area: input.area?.trim() || '',
        gpsLat: input.gpsLat,
        gpsLng: input.gpsLng,
        category: input.category || 'B',
        creditLimit: Math.max(0, Number(input.creditLimit) || 0),
        previousDue: prevDue,
        currentDue: isEdit ? Number(input.currentDue ?? prevDue) : prevDue,
        photoUrl: input.photoUrl,
        syncStatus: 'pending_sync',
        createdAt: input.createdAt || now,
        updatedAt: now,
      };
      setData((prev) => {
        const customers = isEdit
          ? prev.customers.map((c) => (c.id === id ? customer : c))
          : [customer, ...prev.customers];
        const customerLedger =
          !isEdit && prevDue > 0
            ? [
                {
                  id: genId('led'),
                  distributorId: prev.settings.id,
                  partyId: id,
                  partyName: customer.shopName,
                  type: 'opening' as const,
                  referenceNo: 'OPENING',
                  debit: prevDue,
                  credit: 0,
                  balanceAfter: prevDue,
                  note: 'প্রারম্ভিক বকেয়া',
                  date: todayISO(),
                  createdAt: now,
                },
                ...prev.customerLedger,
              ]
            : prev.customerLedger;
        return {
          ...prev,
          customers,
          customerLedger,
          auditLogs: appendAudit(
            prev,
            isEdit ? 'CUSTOMER_UPDATE' : 'CUSTOMER_CREATE',
            'customer',
            id,
            `${customer.shopName} (${customer.mobile})`
          ),
          syncQueue: enqueueSync(prev, 'customers', id, 'set', customer as unknown as Record<string, unknown>),
        };
      });
      showToast(lang === 'bn' ? 'দোকানের তথ্য সংরক্ষিত হয়েছে' : 'Customer saved', 'success');
      return customer;
    },
    [appendAudit, data.settings.id, enqueueSync, lang, showToast]
  );

  const deleteCustomer = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
        auditLogs: appendAudit(prev, 'CUSTOMER_DELETE', 'customer', id, id),
        syncQueue: enqueueSync(prev, 'customers', id, 'delete', { id }),
      }));
      showToast(lang === 'bn' ? 'কাস্টমার মুছে ফেলা হয়েছে' : 'Customer removed', 'info');
    },
    [appendAudit, enqueueSync, lang, showToast]
  );

  // --- SUPPLIERS ---
  const saveSupplier = useCallback(
    (input: Partial<Supplier> & { name: string; company: string; mobile: string }) => {
      const now = new Date().toISOString();
      const id = input.id || genId('sup');
      const isEdit = Boolean(input.id);
      const prevDue = Number(input.previousDue) || 0;
      const supplier: Supplier = {
        id,
        distributorId: data.settings.id,
        name: input.name.trim(),
        company: input.company.trim(),
        mobile: input.mobile.trim(),
        address: input.address?.trim() || '',
        previousDue: prevDue,
        currentDue: isEdit ? Number(input.currentDue ?? prevDue) : prevDue,
        syncStatus: 'pending_sync',
        createdAt: input.createdAt || now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        suppliers: isEdit
          ? prev.suppliers.map((s) => (s.id === id ? supplier : s))
          : [supplier, ...prev.suppliers],
        auditLogs: appendAudit(prev, isEdit ? 'SUPPLIER_UPDATE' : 'SUPPLIER_CREATE', 'supplier', id, supplier.company),
        syncQueue: enqueueSync(prev, 'suppliers', id, 'set', supplier as unknown as Record<string, unknown>),
      }));
      showToast(lang === 'bn' ? 'সরবরাহকারী সংরক্ষিত হয়েছে' : 'Supplier saved', 'success');
      return supplier;
    },
    [appendAudit, data.settings.id, enqueueSync, lang, showToast]
  );

  // --- CREATE SALE (Atomic financial + stock + ledger + delivery) ---
  const createSale = useCallback(
    (input: CreateSaleInput) => {
      const customer = data.customers.find((c) => c.id === input.customerId);
      if (!customer) return { error: lang === 'bn' ? 'দোকান নির্বাচন করুন' : 'Please select a customer' };
      if (!input.items.length) return { error: lang === 'bn' ? 'অন্তত একটি পণ্য যোগ করুন' : 'Add at least one product' };

      const saleId = genId('sale');
      const idemKey = `idem-${saleId}`;
      const seq = data.sales.length + 1001;
      const invoiceNo = `${data.settings.invoicePrefix}-${new Date().getFullYear()}-${seq}`;
      const now = new Date().toISOString();
      const saleDate = input.date || todayISO();

      const items: SaleItem[] = [];
      let subtotal = 0;
      let cogsTotal = 0;

      for (const line of input.items) {
        const prod = data.products.find((p) => p.id === line.productId);
        if (!prod) continue;
        const qty = Math.max(0, Number(line.qty) || 0);
        const freeQty = Math.max(0, Number(line.freeQty) || 0);
        if (qty + freeQty <= 0) continue;
        const unitPrice = Math.max(0, Number(line.unitPrice) || 0);
        const lineDiscount = Math.max(0, Number(line.discount) || 0);
        const lineTotal = Math.max(0, qty * unitPrice - lineDiscount);
        subtotal += lineTotal;
        // True COGS includes cost of free bonus units too!
        cogsTotal += (qty + freeQty) * prod.purchasePrice;
        items.push({
          id: genId('si'),
          saleId,
          productId: prod.id,
          productName: prod.nameBn,
          sku: prod.sku,
          qty,
          freeQty,
          unitPrice,
          purchasePrice: prod.purchasePrice,
          discount: lineDiscount,
          lineTotal,
        });
      }

      if (items.length === 0) {
        return { error: lang === 'bn' ? 'বৈধ পরিমাণ দিন' : 'Enter valid quantities' };
      }

      const overallDiscount = Math.max(0, Number(input.overallDiscount) || 0);
      const netTotal = Math.max(0, subtotal - overallDiscount);
      const rawPaid = Math.max(0, Math.min(netTotal, Number(input.paidAmount) || 0));

      // Every logged-in distributor has full access to verify MFS payments immediately
      const isMfsOrBank = input.paymentMethod !== 'cash';
      const isAdminRole = Boolean(currentUser);
      const initialVerification: VerificationStatus =
        !isMfsOrBank || isAdminRole ? 'verified' : 'pending_verification';

      // Only verified payments reduce customer due immediately
      const effectivePaidForDue = initialVerification === 'verified' ? rawPaid : 0;
      const dueAmount = netTotal - effectivePaidForDue;
      const saleType =
        effectivePaidForDue >= netTotal ? 'cash' : effectivePaidForDue > 0 ? 'partial' : 'credit';

      // True Gross Profit = Net Sales - COGS (never sales revenue alone)
      const grossProfit = netTotal - cogsTotal;

      const projectedDue = customer.currentDue + dueAmount;
      const creditWarning =
        customer.creditLimit > 0 && projectedDue > customer.creditLimit
          ? lang === 'bn'
            ? `সতর্কতা: এই বিক্রয়ের পর বকেয়া (৳${projectedDue}) ক্রেডিট সীমা (৳${customer.creditLimit}) অতিক্রম করবে!`
            : `Warning: New due (৳${projectedDue}) exceeds credit limit (৳${customer.creditLimit})!`
          : undefined;

      const sale: Sale = {
        id: saleId,
        idempotencyKey: idemKey,
        distributorId: data.settings.id,
        invoiceNo,
        customerId: customer.id,
        customerName: customer.shopName,
        customerMobile: customer.mobile,
        customerArea: customer.area,
        staffId: currentUser?.uid || 'admin-seed',
        staffName: currentUser?.name || 'Admin',
        saleType,
        paymentMethod: input.paymentMethod,
        items,
        subtotal,
        discount: overallDiscount,
        netTotal,
        paidAmount: rawPaid,
        dueAmount,
        cogsTotal,
        grossProfit,
        date: saleDate,
        note: input.note,
        trxId: input.trxId,
        paymentReference: input.paymentReference,
        syncStatus: 'pending_sync',
        createdAt: now,
      };

      setData((prev) => {
        // Deduct stock atomically and log stock movements
        const nextProducts = prev.products.map((p) => {
          const sold = items.filter((it) => it.productId === p.id);
          if (!sold.length) return p;
          const totalOut = sold.reduce((s, it) => s + it.qty + it.freeQty, 0);
          return { ...p, currentStock: p.currentStock - totalOut, syncStatus: 'pending_sync' as const, updatedAt: now };
        });

        const newMovements: StockMovement[] = items.map((it) => {
          const updatedProd = nextProducts.find((p) => p.id === it.productId);
          return {
            id: genId('stm'),
            distributorId: prev.settings.id,
            productId: it.productId,
            productName: it.productName,
            type: 'sale',
            quantityDelta: -(it.qty + it.freeQty),
            stockAfter: updatedProd?.currentStock ?? 0,
            referenceId: invoiceNo,
            reason: `${customer.shopName} এ বিক্রয় (${it.freeQty > 0 ? `+${it.freeQty} ফ্রি` : ''})`,
            actorName: currentUser?.name || 'Admin',
            date: saleDate,
            createdAt: now,
          };
        });

        // Update customer due
        const nextCustomers = prev.customers.map((c) =>
          c.id === customer.id
            ? { ...c, currentDue: c.currentDue + dueAmount, syncStatus: 'pending_sync' as const, updatedAt: now }
            : c
        );

        // Append ledger entries
        const saleBalance = customer.currentDue + netTotal;
        const newLedger = [
          {
            id: genId('led'),
            distributorId: prev.settings.id,
            partyId: customer.id,
            partyName: customer.shopName,
            type: 'sale' as const,
            referenceNo: invoiceNo,
            debit: netTotal,
            credit: 0,
            balanceAfter: saleBalance,
            note: `${saleType === 'cash' ? 'নগদ' : 'বাকিতে/আংশিক'} বিক্রয় চালান`,
            date: saleDate,
            createdAt: now,
          },
          ...prev.customerLedger,
        ];

        const nextPayments = [...prev.payments];
        let syncQueue = enqueueSync(prev, 'sales', saleId, 'set', {
          id: sale.id,
          idempotencyKey: sale.idempotencyKey,
          distributorId: sale.distributorId,
          invoiceNo: sale.invoiceNo,
          customerId: sale.customerId,
          customerName: sale.customerName,
          staffId: sale.staffId,
          saleType: sale.saleType,
          subtotal: sale.subtotal,
          discount: sale.discount,
          netTotal: sale.netTotal,
          paidAmount: sale.paidAmount,
          dueAmount: sale.dueAmount,
          cogsTotal: sale.cogsTotal,
          grossProfit: sale.grossProfit,
          date: sale.date,
        }, idemKey);

        if (rawPaid > 0) {
          const payId = genId('pay');
          const pay: Payment = {
            id: payId,
            idempotencyKey: `idem-${payId}`,
            distributorId: prev.settings.id,
            partyType: 'customer',
            partyId: customer.id,
            partyName: customer.shopName,
            saleId,
            amount: rawPaid,
            method: input.paymentMethod,
            trxId: input.trxId,
            reference: input.paymentReference,
            verificationStatus: initialVerification,
            recordedBy: currentUser?.uid || 'admin-seed',
            recordedByName: currentUser?.name || 'Admin',
            verifiedBy: initialVerification === 'verified' ? currentUser?.uid || 'admin-seed' : undefined,
            verifiedAt: initialVerification === 'verified' ? now : undefined,
            date: saleDate,
            note: `চালান ${invoiceNo} বাবদ পেমেন্ট`,
            syncStatus: 'pending_sync',
            createdAt: now,
          };
          nextPayments.unshift(pay);
          if (initialVerification === 'verified') {
            newLedger.unshift({
              id: genId('led'),
              distributorId: prev.settings.id,
              partyId: customer.id,
              partyName: customer.shopName,
              type: 'payment',
              referenceNo: `${input.paymentMethod.toUpperCase()}-${invoiceNo}`,
              debit: 0,
              credit: rawPaid,
              balanceAfter: saleBalance - rawPaid,
              note: `পেমেন্ট (${input.paymentMethod})`,
              date: saleDate,
              createdAt: now,
            });
          }
          syncQueue = enqueueSync({ ...prev, syncQueue }, 'payments', payId, 'set', pay as unknown as Record<string, unknown>, pay.idempotencyKey);
        }

        // Create delivery challan if requested
        const nextDeliveries = [...prev.deliveries];
        if (input.assignDeliveryUid) {
          const staff = prev.users.find((u) => u.uid === input.assignDeliveryUid);
          const delId = genId('del');
          const challanNo = `CH-${new Date().getFullYear()}-${500 + prev.deliveries.length + 1}`;
          const orderedQty = items.reduce((s, it) => s + it.qty + it.freeQty, 0);
          const del: Delivery = {
            id: delId,
            distributorId: prev.settings.id,
            saleId,
            invoiceNo,
            challanNo,
            customerId: customer.id,
            customerName: customer.shopName,
            customerArea: customer.area,
            customerMobile: customer.mobile,
            assignedToUid: input.assignDeliveryUid,
            assignedToName: staff?.name || 'Delivery Staff',
            status: 'pending',
            orderedQty,
            deliveredQty: 0,
            paymentCollected: 0,
            deliveryExpense: 0,
            date: saleDate,
            updatedAt: now,
            syncStatus: 'pending_sync',
          };
          nextDeliveries.unshift(del);
          syncQueue = enqueueSync({ ...prev, syncQueue }, 'deliveries', delId, 'set', del as unknown as Record<string, unknown>);
        }

        return {
          ...prev,
          products: nextProducts,
          customers: nextCustomers,
          sales: [sale, ...prev.sales],
          payments: nextPayments,
          customerLedger: newLedger,
          stockMovements: [...newMovements, ...prev.stockMovements],
          deliveries: nextDeliveries,
          auditLogs: appendAudit(
            prev,
            'SALE_CREATE',
            'sale',
            saleId,
            `${invoiceNo} · ${customer.shopName} · ৳${netTotal} (লাভ: ৳${grossProfit})`
          ),
          syncQueue,
        };
      });

      showToast(
        lang === 'bn'
          ? `চালান ${invoiceNo} সফলভাবে তৈরি হয়েছে`
          : `Invoice ${invoiceNo} created`,
        'success'
      );
      return { sale, creditWarning };
    },
    [appendAudit, currentUser, data, enqueueSync, lang, showToast]
  );

  // --- RECORD PAYMENT (Manual MFS Verification Rule Enforced) ---
  const recordPayment = useCallback(
    (input: CreatePaymentInput) => {
      const amount = Number(input.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        return { error: lang === 'bn' ? 'সঠিক পরিমাণ লিখুন' : 'Enter a valid positive amount' };
      }
      const isCustomer = input.partyType === 'customer';
      const party = isCustomer
        ? data.customers.find((c) => c.id === input.partyId)
        : data.suppliers.find((s) => s.id === input.partyId);
      if (!party) {
        return { error: lang === 'bn' ? 'পার্টি খুঁজে পাওয়া যায়নি' : 'Party not found' };
      }

      const isMfsOrBank = input.method !== 'cash';
      if (isMfsOrBank && !input.trxId?.trim()) {
        return {
          error:
            lang === 'bn'
              ? 'বিকাশ/নগদ/ব্যাংক পেমেন্টের জন্য ট্রানজেকশন আইডি (TrxID) আবশ্যক'
              : 'Transaction ID (TrxID) is required for bKash/Nagad/Bank payments',
        };
      }

      const now = new Date().toISOString();
      const payId = genId('pay');
      const idemKey = `idem-${payId}`;
      const payDate = input.date || todayISO();
      // NEVER claim MFS payment is verified without explicit manual confirmation!
      const verificationStatus: VerificationStatus = isMfsOrBank ? 'pending_verification' : 'verified';
      const partyName = isCustomer ? (party as Customer).shopName : (party as Supplier).company;

      const payment: Payment = {
        id: payId,
        idempotencyKey: idemKey,
        distributorId: data.settings.id,
        partyType: input.partyType,
        partyId: input.partyId,
        partyName,
        saleId: input.saleId,
        amount,
        method: input.method,
        trxId: input.trxId?.trim(),
        reference: input.reference?.trim(),
        verificationStatus,
        recordedBy: currentUser?.uid || 'admin-seed',
        recordedByName: currentUser?.name || 'Admin',
        verifiedBy: verificationStatus === 'verified' ? currentUser?.uid || 'admin-seed' : undefined,
        verifiedAt: verificationStatus === 'verified' ? now : undefined,
        date: payDate,
        note: input.note,
        syncStatus: 'pending_sync',
        createdAt: now,
      };

      setData((prev) => {
        let nextCustomers = prev.customers;
        let nextSuppliers = prev.suppliers;
        let nextCustLedger = prev.customerLedger;
        let nextSupLedger = prev.supplierLedger;

        if (verificationStatus === 'verified') {
          if (isCustomer) {
            const c = prev.customers.find((x) => x.id === input.partyId);
            const newBal = (c?.currentDue ?? 0) - amount;
            nextCustomers = prev.customers.map((x) =>
              x.id === input.partyId ? { ...x, currentDue: newBal, updatedAt: now, syncStatus: 'pending_sync' } : x
            );
            nextCustLedger = [
              {
                id: genId('led'),
                distributorId: prev.settings.id,
                partyId: input.partyId,
                partyName,
                type: 'payment',
                referenceNo: input.trxId || `CASH-${payId.slice(-4)}`,
                debit: 0,
                credit: amount,
                balanceAfter: newBal,
                note: input.note || 'বকেয়া আদায়',
                date: payDate,
                createdAt: now,
              },
              ...prev.customerLedger,
            ];
          } else {
            const s = prev.suppliers.find((x) => x.id === input.partyId);
            const newBal = (s?.currentDue ?? 0) - amount;
            nextSuppliers = prev.suppliers.map((x) =>
              x.id === input.partyId ? { ...x, currentDue: newBal, updatedAt: now, syncStatus: 'pending_sync' } : x
            );
            nextSupLedger = [
              {
                id: genId('sled'),
                distributorId: prev.settings.id,
                partyId: input.partyId,
                partyName,
                type: 'payment',
                referenceNo: input.trxId || `PAY-${payId.slice(-4)}`,
                debit: 0,
                credit: amount,
                balanceAfter: newBal,
                note: input.note || 'সরবরাহকারীকে পরিশোধ',
                date: payDate,
                createdAt: now,
              },
              ...prev.supplierLedger,
            ];
          }
        }

        const nextNotifs =
          verificationStatus === 'pending_verification'
            ? [
                {
                  id: genId('notif'),
                  title: 'MFS পেমেন্ট যাচাই প্রয়োজন',
                  message: `${partyName} — ${input.method.toUpperCase()} ৳${amount} (TrxID: ${input.trxId})`,
                  type: 'pending_mfs' as const,
                  read: false,
                  createdAt: now,
                },
                ...prev.notifications,
              ]
            : prev.notifications;

        return {
          ...prev,
          customers: nextCustomers,
          suppliers: nextSuppliers,
          customerLedger: nextCustLedger,
          supplierLedger: nextSupLedger,
          payments: [payment, ...prev.payments],
          notifications: nextNotifs,
          auditLogs: appendAudit(
            prev,
            'PAYMENT_RECORD',
            'payment',
            payId,
            `${partyName} · ${input.method} ৳${amount} (${verificationStatus})`
          ),
          syncQueue: enqueueSync(prev, 'payments', payId, 'set', payment as unknown as Record<string, unknown>, idemKey),
        };
      });

      showToast(
        verificationStatus === 'pending_verification'
          ? lang === 'bn'
            ? 'পেমেন্ট সংরক্ষিত — অ্যাডমিন যাচাইয়ের পর বকেয়া কমবে'
            : 'Saved as Pending Verification until manually confirmed'
          : lang === 'bn'
          ? 'নগদ পেমেন্ট সফলভাবে গ্রহণ করা হয়েছে'
          : 'Cash payment recorded and verified',
        verificationStatus === 'pending_verification' ? 'info' : 'success'
      );
      return payment;
    },
    [appendAudit, currentUser, data, enqueueSync, lang, showToast]
  );

  // --- MANUAL MFS VERIFICATION ---
  const verifyPayment = useCallback(
    (paymentId: string, status: Exclude<VerificationStatus, 'pending_verification'>) => {
      if (!currentUser) {
        showToast(lang === 'bn' ? 'পেমেন্ট যাচাই করতে প্রথমে লগইন করুন' : 'Sign in to verify payments', 'error');
        return;
      }
      const now = new Date().toISOString();
      setData((prev) => {
        const pay = prev.payments.find((p) => p.id === paymentId);
        if (!pay || pay.verificationStatus !== 'pending_verification') return prev;

        const updatedPay: Payment = {
          ...pay,
          verificationStatus: status,
          verifiedBy: currentUser.uid,
          verifiedAt: now,
          syncStatus: 'pending_sync',
        };

        let nextCustomers = prev.customers;
        let nextSuppliers = prev.suppliers;
        let nextCustLedger = prev.customerLedger;
        let nextSupLedger = prev.supplierLedger;
        let nextSyncQueue = enqueueSync(
          prev,
          'payments',
          paymentId,
          'update',
          {
            verificationStatus: status,
            verifiedBy: updatedPay.verifiedBy,
            verifiedAt: updatedPay.verifiedAt,
            reference: updatedPay.reference || '',
            updatedAt: now,
          },
          `payment-verify-${paymentId}-${status}`
        );

        if (status === 'verified') {
          if (pay.partyType === 'customer') {
            const c = prev.customers.find((x) => x.id === pay.partyId);
            const newBal = (c?.currentDue ?? 0) - pay.amount;
            const updatedCustomer = c ? { ...c, currentDue: newBal, updatedAt: now, syncStatus: 'pending_sync' as const } : null;
            nextCustomers = prev.customers.map((x) =>
              x.id === pay.partyId && updatedCustomer ? updatedCustomer : x
            );
            if (updatedCustomer) {
              nextSyncQueue = enqueueSync(
                { ...prev, syncQueue: nextSyncQueue },
                'customers',
                updatedCustomer.id,
                'set',
                updatedCustomer as unknown as Record<string, unknown>,
                `payment-verify-cust-${paymentId}`
              );
            }
            nextCustLedger = [
              {
                id: genId('led'),
                distributorId: prev.settings.id,
                partyId: pay.partyId,
                partyName: pay.partyName,
                type: 'payment',
                referenceNo: pay.trxId || pay.id,
                debit: 0,
                credit: pay.amount,
                balanceAfter: newBal,
                note: `যাচাইকৃত ${pay.method.toUpperCase()} পেমেন্ট`,
                date: pay.date,
                createdAt: now,
              },
              ...prev.customerLedger,
            ];
          } else {
            const s = prev.suppliers.find((x) => x.id === pay.partyId);
            const newBal = (s?.currentDue ?? 0) - pay.amount;
            const updatedSupplier = s ? { ...s, currentDue: newBal, updatedAt: now, syncStatus: 'pending_sync' as const } : null;
            nextSuppliers = prev.suppliers.map((x) =>
              x.id === pay.partyId && updatedSupplier ? updatedSupplier : x
            );
            if (updatedSupplier) {
              nextSyncQueue = enqueueSync(
                { ...prev, syncQueue: nextSyncQueue },
                'suppliers',
                updatedSupplier.id,
                'set',
                updatedSupplier as unknown as Record<string, unknown>,
                `payment-verify-sup-${paymentId}`
              );
            }
            nextSupLedger = [
              {
                id: genId('sled'),
                distributorId: prev.settings.id,
                partyId: pay.partyId,
                partyName: pay.partyName,
                type: 'payment',
                referenceNo: pay.trxId || pay.id,
                debit: 0,
                credit: pay.amount,
                balanceAfter: newBal,
                note: `যাচাইকৃত ${pay.method.toUpperCase()} পরিশোধ`,
                date: pay.date,
                createdAt: now,
              },
              ...prev.supplierLedger,
            ];
          }
        }

        return {
          ...prev,
          customers: nextCustomers,
          suppliers: nextSuppliers,
          customerLedger: nextCustLedger,
          supplierLedger: nextSupLedger,
          payments: prev.payments.map((p) => (p.id === paymentId ? updatedPay : p)),
          auditLogs: appendAudit(
            prev,
            `PAYMENT_${status.toUpperCase()}`,
            'payment',
            paymentId,
            `${pay.partyName} · ${pay.method} ৳${pay.amount} → ${status}`
          ),
          syncQueue: nextSyncQueue,
        };
      });
      showToast(
        status === 'verified'
          ? lang === 'bn' ? 'পেমেন্ট যাচাই ও লেজার আপডেট সম্পন্ন' : 'Payment verified & ledger updated'
          : lang === 'bn' ? 'পেমেন্ট বাতিল করা হয়েছে' : 'Payment rejected',
        status === 'verified' ? 'success' : 'info'
      );
    },
    [appendAudit, currentUser, enqueueSync, lang, showToast]
  );

  // --- CREATE PURCHASE ---
  const createPurchase = useCallback(
    (input: CreatePurchaseInput) => {
      const sup = data.suppliers.find((s) => s.id === input.supplierId);
      if (!sup) return { error: lang === 'bn' ? 'সরবরাহকারী নির্বাচন করুন' : 'Select a supplier' };
      if (!input.items.length) return { error: lang === 'bn' ? 'পণ্য যোগ করুন' : 'Add at least one item' };

      const now = new Date().toISOString();
      const purId = genId('pur');
      const invoiceNo = `PUR-${new Date().getFullYear()}-${200 + data.purchases.length + 1}`;
      const date = input.date || todayISO();

      const items: PurchaseItem[] = input.items
        .filter((i) => i.qty > 0 && i.unitCost >= 0)
        .map((i) => {
          const prod = data.products.find((p) => p.id === i.productId);
          return {
            id: genId('pi'),
            purchaseId: purId,
            productId: i.productId,
            productName: prod?.nameBn || i.productId,
            qty: i.qty,
            unitCost: i.unitCost,
            lineTotal: i.qty * i.unitCost,
          };
        });

      const totalAmount = items.reduce((s, it) => s + it.lineTotal, 0);
      const paidAmount = Math.min(totalAmount, Math.max(0, Number(input.paidAmount) || 0));
      const dueAmount = totalAmount - paidAmount;

      const purchase: Purchase = {
        id: purId,
        idempotencyKey: `idem-${purId}`,
        distributorId: data.settings.id,
        invoiceNo,
        supplierId: sup.id,
        supplierName: sup.company,
        items,
        totalAmount,
        paidAmount,
        dueAmount,
        paymentMethod: input.paymentMethod,
        date,
        note: input.note,
        syncStatus: 'pending_sync',
        createdAt: now,
      };

      setData((prev) => {
        const nextProducts = prev.products.map((p) => {
          const match = items.filter((it) => it.productId === p.id);
          if (!match.length) return p;
          const added = match.reduce((s, it) => s + it.qty, 0);
          return {
            ...p,
            currentStock: p.currentStock + added,
            purchasePrice: match[match.length - 1].unitCost,
            syncStatus: 'pending_sync' as const,
            updatedAt: now,
          };
        });

        const movements: StockMovement[] = items.map((it) => ({
          id: genId('stm'),
          distributorId: prev.settings.id,
          productId: it.productId,
          productName: it.productName,
          type: 'purchase',
          quantityDelta: it.qty,
          stockAfter: nextProducts.find((p) => p.id === it.productId)?.currentStock ?? 0,
          referenceId: invoiceNo,
          reason: `${sup.company} থেকে ক্রয়`,
          actorName: currentUser?.name || 'Admin',
          date,
          createdAt: now,
        }));

        const newBal = sup.currentDue + dueAmount;
        return {
          ...prev,
          products: nextProducts,
          suppliers: prev.suppliers.map((s) =>
            s.id === sup.id ? { ...s, currentDue: newBal, updatedAt: now, syncStatus: 'pending_sync' } : s
          ),
          purchases: [purchase, ...prev.purchases],
          supplierLedger: [
            {
              id: genId('sled'),
              distributorId: prev.settings.id,
              partyId: sup.id,
              partyName: sup.company,
              type: 'purchase',
              referenceNo: invoiceNo,
              debit: totalAmount,
              credit: paidAmount,
              balanceAfter: newBal,
              note: input.note || 'ক্রয় চালান',
              date,
              createdAt: now,
            },
            ...prev.supplierLedger,
          ],
          stockMovements: [...movements, ...prev.stockMovements],
          auditLogs: appendAudit(prev, 'PURCHASE_CREATE', 'purchase', purId, `${invoiceNo} · ${sup.company} · ৳${totalAmount}`),
          syncQueue: enqueueSync(prev, 'purchases', purId, 'set', purchase as unknown as Record<string, unknown>, purchase.idempotencyKey),
        };
      });

      showToast(lang === 'bn' ? `ক্রয় চালান ${invoiceNo} সংরক্ষিত` : `Purchase ${invoiceNo} saved`, 'success');
      return purchase;
    },
    [appendAudit, currentUser, data, enqueueSync, lang, showToast]
  );

  // --- STOCK ADJUSTMENT ---
  const adjustStock = useCallback(
    (productId: string, type: StockMovementType, qtyDelta: number, reason: string) => {
      const now = new Date().toISOString();
      setData((prev) => {
        const prod = prev.products.find((p) => p.id === productId);
        if (!prod) return prev;
        const delta = type === 'damage' ? -Math.abs(qtyDelta) : qtyDelta;
        const stockAfter = prod.currentStock + delta;
        const move: StockMovement = {
          id: genId('stm'),
          distributorId: prev.settings.id,
          productId,
          productName: prod.nameBn,
          type,
          quantityDelta: delta,
          stockAfter,
          referenceId: `ADJ-${Date.now().toString().slice(-5)}`,
          reason,
          actorName: currentUser?.name || 'Admin',
          date: todayISO(),
          createdAt: now,
        };
        return {
          ...prev,
          products: prev.products.map((p) =>
            p.id === productId ? { ...p, currentStock: stockAfter, updatedAt: now, syncStatus: 'pending_sync' } : p
          ),
          stockMovements: [move, ...prev.stockMovements],
          auditLogs: appendAudit(prev, 'STOCK_ADJUST', 'product', productId, `${prod.nameBn}: ${delta > 0 ? `+${delta}` : delta} (${type})`),
          syncQueue: enqueueSync(prev, 'stock_movements', move.id, 'set', move as unknown as Record<string, unknown>),
        };
      });
      showToast(lang === 'bn' ? 'স্টক হালনাগাদ হয়েছে' : 'Stock updated', 'success');
    },
    [appendAudit, currentUser, enqueueSync, lang, showToast]
  );

  // --- RETURNS ---
  const recordReturn = useCallback(
    (input: {
      returnType: 'sale_return' | 'purchase_return';
      referenceNo: string;
      partyId: string;
      productId: string;
      qty: number;
      amount: number;
      reason: string;
    }) => {
      const now = new Date().toISOString();
      const date = todayISO();
      setData((prev) => {
        const prod = prev.products.find((p) => p.id === input.productId);
        if (!prod) return prev;
        const isSaleRet = input.returnType === 'sale_return';
        const partyName = isSaleRet
          ? prev.customers.find((c) => c.id === input.partyId)?.shopName || 'Customer'
          : prev.suppliers.find((s) => s.id === input.partyId)?.company || 'Supplier';
        const delta = isSaleRet ? Math.abs(input.qty) : -Math.abs(input.qty);
        const stockAfter = prod.currentStock + delta;

        const ret: ReturnRecord = {
          id: genId('ret'),
          distributorId: prev.settings.id,
          returnType: input.returnType,
          referenceId: input.referenceNo,
          referenceNo: input.referenceNo,
          partyId: input.partyId,
          partyName,
          productId: input.productId,
          productName: prod.nameBn,
          qty: Math.abs(input.qty),
          amount: Math.abs(input.amount),
          reason: input.reason,
          date,
          createdAt: now,
          syncStatus: 'pending_sync',
        };

        const move: StockMovement = {
          id: genId('stm'),
          distributorId: prev.settings.id,
          productId: prod.id,
          productName: prod.nameBn,
          type: input.returnType,
          quantityDelta: delta,
          stockAfter,
          referenceId: input.referenceNo,
          reason: input.reason,
          actorName: currentUser?.name || 'Admin',
          date,
          createdAt: now,
        };

        return {
          ...prev,
          products: prev.products.map((p) =>
            p.id === prod.id ? { ...p, currentStock: stockAfter, updatedAt: now, syncStatus: 'pending_sync' } : p
          ),
          customers: isSaleRet
            ? prev.customers.map((c) =>
                c.id === input.partyId ? { ...c, currentDue: c.currentDue - input.amount, updatedAt: now } : c
              )
            : prev.customers,
          suppliers: !isSaleRet
            ? prev.suppliers.map((s) =>
                s.id === input.partyId ? { ...s, currentDue: s.currentDue - input.amount, updatedAt: now } : s
              )
            : prev.suppliers,
          returns: [ret, ...prev.returns],
          stockMovements: [move, ...prev.stockMovements],
          auditLogs: appendAudit(prev, 'RETURN_RECORD', 'return', ret.id, `${input.returnType} · ${prod.nameBn} × ${input.qty}`),
          syncQueue: enqueueSync(prev, 'returns', ret.id, 'set', ret as unknown as Record<string, unknown>),
        };
      });
      showToast(lang === 'bn' ? 'রিটার্ন সংরক্ষিত ও স্টক আপডেট হয়েছে' : 'Return saved & stock updated', 'success');
    },
    [appendAudit, currentUser, enqueueSync, lang, showToast]
  );

  // --- DELIVERY UPDATE ---
  const updateDelivery = useCallback(
    (
      deliveryId: string,
      patch: {
        status: DeliveryStatus;
        deliveredQty: number;
        paymentCollected: number;
        deliveryExpense: number;
        proofNote?: string;
        assignedToUid?: string;
      }
    ) => {
      const now = new Date().toISOString();
      setData((prev) => {
        const target = prev.deliveries.find((d) => d.id === deliveryId);
        if (!target) return prev;
        const staff = patch.assignedToUid
          ? prev.users.find((u) => u.uid === patch.assignedToUid)
          : undefined;
        const updated: Delivery = {
          ...target,
          status: patch.status,
          deliveredQty: patch.deliveredQty,
          paymentCollected: patch.paymentCollected,
          deliveryExpense: patch.deliveryExpense,
          proofNote: patch.proofNote ?? target.proofNote,
          assignedToUid: patch.assignedToUid ?? target.assignedToUid,
          assignedToName: staff?.name ?? target.assignedToName,
          updatedAt: now,
          syncStatus: 'pending_sync',
        };
        return {
          ...prev,
          deliveries: prev.deliveries.map((d) => (d.id === deliveryId ? updated : d)),
          auditLogs: appendAudit(
            prev,
            'DELIVERY_UPDATE',
            'delivery',
            deliveryId,
            `${target.challanNo} → ${patch.status} (আদায়: ৳${patch.paymentCollected})`
          ),
          syncQueue: enqueueSync(prev, 'deliveries', deliveryId, 'set', updated as unknown as Record<string, unknown>),
        };
      });
      showToast(lang === 'bn' ? 'ডেলিভারি আপডেট সম্পন্ন' : 'Delivery updated', 'success');
    },
    [appendAudit, enqueueSync, lang, showToast]
  );

  // --- EXPENSES ---
  const addExpense = useCallback(
    (input: {
      category: ExpenseCategory;
      amount: number;
      paymentMethod: PaymentMethod;
      note: string;
      date?: string;
    }) => {
      const now = new Date().toISOString();
      const id = genId('exp');
      const expense: Expense = {
        id,
        distributorId: data.settings.id,
        category: input.category,
        amount: Math.max(0, Number(input.amount) || 0),
        paymentMethod: input.paymentMethod,
        note: input.note.trim(),
        date: input.date || todayISO(),
        recordedBy: currentUser?.uid || 'admin-seed',
        recordedByName: currentUser?.name || 'Admin',
        syncStatus: 'pending_sync',
        createdAt: now,
      };
      setData((prev) => ({
        ...prev,
        expenses: [expense, ...prev.expenses],
        auditLogs: appendAudit(prev, 'EXPENSE_ADD', 'expense', id, `${expense.category} · ৳${expense.amount}`),
        syncQueue: enqueueSync(prev, 'expenses', id, 'set', expense as unknown as Record<string, unknown>),
      }));
      showToast(lang === 'bn' ? 'খরচ লিপিবদ্ধ হয়েছে' : 'Expense added', 'success');
    },
    [appendAudit, currentUser, data.settings.id, enqueueSync, lang, showToast]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== id),
        syncQueue: enqueueSync(prev, 'expenses', id, 'delete', { id }),
      }));
      showToast(lang === 'bn' ? 'খরচ মুছে ফেলা হয়েছে' : 'Expense deleted', 'info');
    },
    [enqueueSync, lang, showToast]
  );

  // --- STAFF & ATTENDANCE ---
  const saveStaff = useCallback(
    (input: Partial<UserProfile> & { name: string; email: string; role: UserRole }) => {
      const now = new Date().toISOString();
      const uid = input.uid || genId('staff');
      const isEdit = Boolean(input.uid);
      const profile: UserProfile = {
        uid,
        distributorId: data.settings.id,
        name: input.name.trim(),
        email: input.email.trim(),
        phone: input.phone?.trim() || '',
        role: input.role,
        status: input.status || 'active',
        salary: Number(input.salary) || 0,
        dailySalesTarget: Number(input.dailySalesTarget) || 0,
        collectionTarget: Number(input.collectionTarget) || 0,
        createdAt: input.createdAt || now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        users: isEdit ? prev.users.map((u) => (u.uid === uid ? profile : u)) : [...prev.users, profile],
        auditLogs: appendAudit(prev, isEdit ? 'STAFF_UPDATE' : 'STAFF_CREATE', 'user', uid, `${profile.name} (${profile.role})`),
        syncQueue: enqueueSync(prev, 'users', uid, 'set', profile as unknown as Record<string, unknown>),
      }));
      showToast(lang === 'bn' ? 'স্টাফ তথ্য সংরক্ষিত' : 'Staff saved', 'success');
    },
    [appendAudit, data.settings.id, enqueueSync, lang, showToast]
  );

  const markAttendance = useCallback(
    (staffUid: string, status: AttendanceRecord['status'], note?: string) => {
      const date = todayISO();
      setData((prev) => {
        const staff = prev.users.find((u) => u.uid === staffUid);
        if (!staff) return prev;
        const existingIdx = prev.attendance.findIndex((a) => a.staffUid === staffUid && a.date === date);
        const rec: AttendanceRecord = {
          id: existingIdx >= 0 ? prev.attendance[existingIdx].id : genId('att'),
          distributorId: prev.settings.id,
          staffUid,
          staffName: staff.name,
          date,
          status,
          checkInTime: status === 'present' ? new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : undefined,
          note,
        };
        const nextAttendance =
          existingIdx >= 0
            ? prev.attendance.map((a, i) => (i === existingIdx ? rec : a))
            : [rec, ...prev.attendance];
        return {
          ...prev,
          attendance: nextAttendance,
          syncQueue: enqueueSync(prev, 'attendance', rec.id, 'set', rec as unknown as Record<string, unknown>, `att-${rec.id}-${status}`),
        };
      });
      showToast(lang === 'bn' ? 'হাজিরা আপডেট হয়েছে' : 'Attendance updated', 'success');
    },
    [enqueueSync, lang, showToast]
  );

  // --- SETTINGS / BACKUP ---
  const updateSettings = useCallback(
    (patch: Partial<DistributorSettings>) => {
      setData((prev) => {
        const nextSettings: DistributorSettings = { ...prev.settings, ...patch };
        return {
          ...prev,
          settings: nextSettings,
          auditLogs: appendAudit(prev, 'SETTINGS_UPDATE', 'distributor', prev.settings.id, 'ব্যবসায়িক সেটিংস হালনাগাদ'),
          syncQueue: enqueueSync(
            prev,
            'distributors',
            nextSettings.id,
            'set',
            nextSettings as unknown as Record<string, unknown>,
            `distributors-${nextSettings.id}-${Date.now()}`
          ),
        };
      });
      showToast(lang === 'bn' ? 'সেটিংস সংরক্ষিত হয়েছে' : 'Settings saved', 'success');
    },
    [appendAudit, enqueueSync, lang, showToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const restoreBackup = useCallback(
    (backup: DBMDatabase) => {
      if (!backup || !backup.settings || !Array.isArray(backup.products)) {
        showToast(lang === 'bn' ? 'ভুল ব্যাকআপ ফাইল' : 'Invalid backup file', 'error');
        return false;
      }
      setData(backup);
      showToast(lang === 'bn' ? 'ব্যাকআপ সফলভাবে রিস্টোর হয়েছে' : 'Backup restored successfully', 'success');
      return true;
    },
    [lang, showToast]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createSeedDatabase();
    setData(fresh);
    safeSetStorage(STORAGE_KEY, JSON.stringify(fresh));
    showToast(lang === 'bn' ? 'সব ডেটা পরিষ্কার করা হয়েছে' : 'All data cleared', 'info');
  }, [lang, showToast]);

  const pendingSyncCount = useMemo(
    () => data.syncQueue.filter((q) => q.status === 'pending_sync').length,
    [data.syncQueue]
  );
  const failedSyncCount = useMemo(
    () => data.syncQueue.filter((q) => q.status === 'sync_failed').length,
    [data.syncQueue]
  );

  const value: DBMContextValue = {
    data,
    lang,
    setLang,
    isOnline,
    firebaseReady,
    firebaseConnected,
    firebaseUser,
    currentUser,
    isSyncing,
    toast,
    showToast,
    authError,
    authErrorCode,
    clearAuthError,
    loginWithGoogle,
    loginAsRoleProfile,
    logout,
    syncNow,
    retryFailedSyncs,
    pendingSyncCount,
    failedSyncCount,
    saveProduct,
    deleteProduct,
    saveCustomer,
    deleteCustomer,
    saveSupplier,
    createSale,
    recordPayment,
    verifyPayment,
    createPurchase,
    adjustStock,
    recordReturn,
    updateDelivery,
    addExpense,
    deleteExpense,
    saveStaff,
    markAttendance,
    updateSettings,
    markNotificationRead,
    restoreBackup,
    resetDemoData,
  };

  return <DBMContext.Provider value={value}>{children}</DBMContext.Provider>;
};

export function useDBM(): DBMContextValue {
  const ctx = useContext(DBMContext);
  if (!ctx) throw new Error('useDBM must be used inside DBMProvider');
  return ctx;
}
