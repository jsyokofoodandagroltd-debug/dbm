export type UserRole = 'admin' | 'sales' | 'delivery';
export type AccountStatus = 'active' | 'inactive' | 'suspended';
export type Language = 'bn' | 'en';
export type SyncStatus = 'synced' | 'pending_sync' | 'sync_failed';
export type PaymentMethod = 'cash' | 'bkash' | 'nagad' | 'bank';
export type VerificationStatus = 'verified' | 'pending_verification' | 'rejected';
export type SaleType = 'cash' | 'credit' | 'partial';
export type DeliveryStatus = 'pending' | 'partial' | 'delivered' | 'failed';
export type ExpenseCategory = 'rent' | 'salary' | 'transport' | 'fuel' | 'delivery' | 'electricity' | 'other';
export type StockMovementType =
  | 'opening'
  | 'purchase'
  | 'sale'
  | 'sale_return'
  | 'purchase_return'
  | 'damage'
  | 'adjustment'
  | 'transfer';

export type ScreenId =
  | 'dashboard'
  | 'products'
  | 'customers'
  | 'sales'
  | 'new_sale'
  | 'dues'
  | 'stock'
  | 'purchases'
  | 'suppliers'
  | 'deliveries'
  | 'expenses'
  | 'accounts'
  | 'reports'
  | 'staff'
  | 'settings';

export interface UserProfile {
  uid: string;
  distributorId: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  salary: number;
  dailySalesTarget: number;
  collectionTarget: number;
  createdAt: string;
  updatedAt: string;
}

export interface DistributorSettings {
  id: string;
  businessName: string;
  businessNameBn: string;
  address: string;
  phone: string;
  email: string;
  currency: 'BDT';
  invoicePrefix: string;
  invoiceFooter: string;
  bkashNumber: string;
  nagadNumber: string;
  bankAccount: string;
  printerPaperSize: 'A4' | '80mm' | '58mm';
  ownerUid: string;
  logoDataUrl?: string;
}

export interface Category {
  id: string;
  distributorId: string;
  name: string;
  nameBn: string;
}

export interface Product {
  id: string;
  distributorId: string;
  name: string;
  nameBn: string;
  sku: string;
  category: string;
  unit: string;
  cartonSize: number; // pieces per carton
  purchasePrice: number; // per piece
  wholesalePrice: number; // per piece
  retailPrice: number; // per piece
  openingStock: number; // in pieces
  currentStock: number; // in pieces
  lowStockThreshold: number;
  batchNo: string;
  expiryDate: string;
  freeOffer?: string;
  imageUrl?: string;
  syncStatus: SyncStatus;
  updatedAt: string;
}

export interface Customer {
  id: string;
  distributorId: string;
  shopName: string;
  ownerName: string;
  mobile: string;
  address: string;
  area: string;
  gpsLat?: number;
  gpsLng?: number;
  category: 'A' | 'B' | 'C' | 'Wholesale' | 'Retail';
  creditLimit: number;
  previousDue: number;
  currentDue: number;
  photoUrl?: string;
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Supplier {
  id: string;
  distributorId: string;
  name: string;
  company: string;
  mobile: string;
  address: string;
  previousDue: number;
  currentDue: number;
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  productName: string;
  sku: string;
  qty: number; // total billed pieces
  freeQty: number; // bonus free pieces
  unitPrice: number;
  purchasePrice: number; // snapshot for COGS calculation
  discount: number;
  lineTotal: number;
}

export interface Sale {
  id: string;
  idempotencyKey: string;
  distributorId: string;
  invoiceNo: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  customerArea: string;
  staffId: string;
  staffName: string;
  saleType: SaleType;
  paymentMethod: PaymentMethod;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  netTotal: number;
  paidAmount: number;
  dueAmount: number;
  cogsTotal: number;
  grossProfit: number;
  date: string;
  note?: string;
  paymentReference?: string;
  trxId?: string;
  syncStatus: SyncStatus;
  createdAt: string;
}

export interface Payment {
  id: string;
  idempotencyKey: string;
  distributorId: string;
  partyType: 'customer' | 'supplier';
  partyId: string;
  partyName: string;
  saleId?: string;
  purchaseId?: string;
  amount: number;
  method: PaymentMethod;
  trxId?: string;
  reference?: string;
  verificationStatus: VerificationStatus;
  recordedBy: string;
  recordedByName: string;
  verifiedBy?: string;
  verifiedAt?: string;
  date: string;
  note?: string;
  syncStatus: SyncStatus;
  createdAt: string;
}

export interface LedgerEntry {
  id: string;
  distributorId: string;
  partyId: string;
  partyName: string;
  type: 'opening' | 'sale' | 'purchase' | 'payment' | 'return' | 'adjustment';
  referenceNo: string;
  debit: number; // increases due
  credit: number; // decreases due
  balanceAfter: number;
  note: string;
  date: string;
  createdAt: string;
}

export interface PurchaseItem {
  id: string;
  purchaseId: string;
  productId: string;
  productName: string;
  qty: number;
  unitCost: number;
  lineTotal: number;
}

export interface Purchase {
  id: string;
  idempotencyKey: string;
  distributorId: string;
  invoiceNo: string;
  supplierId: string;
  supplierName: string;
  items: PurchaseItem[];
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod: PaymentMethod;
  date: string;
  note?: string;
  syncStatus: SyncStatus;
  createdAt: string;
}

export interface StockMovement {
  id: string;
  distributorId: string;
  productId: string;
  productName: string;
  type: StockMovementType;
  quantityDelta: number; // positive = in, negative = out
  stockAfter: number;
  referenceId: string;
  reason: string;
  actorName: string;
  date: string;
  createdAt: string;
}

export interface Delivery {
  id: string;
  distributorId: string;
  saleId: string;
  invoiceNo: string;
  challanNo: string;
  customerId: string;
  customerName: string;
  customerArea: string;
  customerMobile: string;
  assignedToUid: string;
  assignedToName: string;
  status: DeliveryStatus;
  orderedQty: number;
  deliveredQty: number;
  paymentCollected: number;
  deliveryExpense: number;
  proofNote?: string;
  date: string;
  updatedAt: string;
  syncStatus: SyncStatus;
}

export interface Expense {
  id: string;
  distributorId: string;
  category: ExpenseCategory;
  amount: number;
  paymentMethod: PaymentMethod;
  note: string;
  date: string;
  recordedBy: string;
  recordedByName: string;
  syncStatus: SyncStatus;
  createdAt: string;
}

export interface ReturnRecord {
  id: string;
  distributorId: string;
  returnType: 'sale_return' | 'purchase_return';
  referenceId: string;
  referenceNo: string;
  partyId: string;
  partyName: string;
  productId: string;
  productName: string;
  qty: number;
  amount: number;
  reason: string;
  date: string;
  createdAt: string;
  syncStatus: SyncStatus;
}

export interface AttendanceRecord {
  id: string;
  distributorId: string;
  staffUid: string;
  staffName: string;
  date: string;
  status: 'present' | 'absent' | 'leave';
  checkInTime?: string;
  note?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'low_stock' | 'pending_mfs' | 'credit_limit' | 'delivery' | 'sync';
  read: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  distributorId: string;
  actorUid: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface SyncQueueItem {
  id: string;
  idempotencyKey: string;
  collection: string;
  docId: string;
  operation: 'set' | 'update' | 'delete';
  payload: Record<string, unknown>;
  status: SyncStatus;
  attempts: number;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DBMDatabase {
  settings: DistributorSettings;
  users: UserProfile[];
  categories: Category[];
  products: Product[];
  customers: Customer[];
  suppliers: Supplier[];
  sales: Sale[];
  payments: Payment[];
  customerLedger: LedgerEntry[];
  supplierLedger: LedgerEntry[];
  purchases: Purchase[];
  stockMovements: StockMovement[];
  deliveries: Delivery[];
  expenses: Expense[];
  returns: ReturnRecord[];
  attendance: AttendanceRecord[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  syncQueue: SyncQueueItem[];
}
