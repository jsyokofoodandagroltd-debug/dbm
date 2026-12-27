# DBM Security Specification

## 1. Core Data Invariants
1. **Internal-Only Access**: No customer self-registration, anonymous access, or customer login exists. Only active distributor personnel (`admin`, `sales`, `delivery`) can access distributor collections.
2. **Idempotent Financial Transactions**: Every sale, payment, and purchase requires a unique `idempotencyKey` (immutable after create) to prevent duplicate entries during offline retries.
3. **Manual MFS Verification**: Mobile financial service payments (`bkash`, `nagad`) and bank transfers created by non-admin staff MUST enter as `verificationStatus: "pending_verification"`. Only an authenticated admin can transition them to `"verified"` or `"rejected"`.
4. **Immutable Ledgers & Audit Trail**: Documents in `sales`, `sale_items`, `payments`, `customer_ledger`, `supplier_ledger`, `stock_movements`, and `audit_logs` cannot be deleted by clients.
5. **Strict RBAC Protection**: Staff cannot elevate their own `role`, modify their own `status`, or edit `suppliers`/`purchases` unless `role == 'admin'`.
6. **PII Isolation**: User profiles (`users/{userId}`) can only be read by the owner or an admin.

## 2. Role Access Matrix
- **Distributor Admin**: Full access across all modules, MFS payment verification, staff & salary management, supplier purchases, stock adjustments, settings, audit logs.
- **Sales Staff**: Customers (create/edit), Sales (create/invoice), Due collection (cash or pending MFS), Returns, assigned deliveries read.
- **Delivery Man**: Assigned deliveries confirmation (`partial`, `delivered`, `failed`), proof of delivery note, collection recording, delivery expense entry.

## 3. Financial Integrity Formulas
- `Customer Due = previousDue + creditSales - verifiedPayments - approvedAdjustments`
- `Current Stock = openingStock + purchases + salesReturns - sales - damage +/- adjustments`
- `Gross Profit = Net Sales - Cost of Goods Sold (COGS)`
- `Net Profit = Gross Profit - Operating Expenses`
