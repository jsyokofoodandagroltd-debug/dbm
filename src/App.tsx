import React, { useState } from 'react';
import { DBMProvider, useDBM } from './lib/dbmStore';
import { LoginView } from './components/LoginView';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { ProductsView } from './components/ProductsView';
import { CustomersView } from './components/CustomersView';
import { NewSaleView } from './components/NewSaleView';
import { SalesView } from './components/SalesView';
import { DuesView } from './components/DuesView';
import { StockView } from './components/StockView';
import { PurchasesView, SuppliersView } from './components/PurchaseSupplierView';
import { DeliveriesView } from './components/DeliveriesView';
import { ExpensesView, AccountsView } from './components/ExpensesAccountsView';
import { ReportsView } from './components/ReportsView';
import { StaffView, SettingsView } from './components/StaffSettingsView';
import type { ScreenId } from './types/dbm';

const DBMRouter: React.FC = () => {
  const { currentUser } = useDBM();
  const [activeScreen, setActiveScreen] = useState<ScreenId>('dashboard');

  if (!currentUser) {
    return <LoginView />;
  }

  const role = currentUser.role;
  const isAdminOnlyScreen =
    activeScreen === 'purchases' ||
    activeScreen === 'suppliers' ||
    activeScreen === 'accounts' ||
    activeScreen === 'staff';
  const safeScreen: ScreenId =
    role !== 'admin' && isAdminOnlyScreen ? 'dashboard' : activeScreen;

  const renderScreen = () => {
    switch (safeScreen) {
      case 'dashboard':
        return <DashboardView onNavigate={setActiveScreen} />;
      case 'products':
        return <ProductsView />;
      case 'customers':
        return <CustomersView />;
      case 'new_sale':
        return <NewSaleView />;
      case 'sales':
        return <SalesView />;
      case 'dues':
        return <DuesView />;
      case 'stock':
        return <StockView />;
      case 'purchases':
        return <PurchasesView />;
      case 'suppliers':
        return <SuppliersView />;
      case 'deliveries':
        return <DeliveriesView />;
      case 'expenses':
        return <ExpensesView />;
      case 'accounts':
        return <AccountsView />;
      case 'reports':
        return <ReportsView />;
      case 'staff':
        return <StaffView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView onNavigate={setActiveScreen} />;
    }
  };

  return (
    <AppShell activeScreen={safeScreen} onNavigate={setActiveScreen}>
      {renderScreen()}
    </AppShell>
  );
};

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message =
      error instanceof Error
        ? error.message
        : typeof error === 'string' && error.trim()
        ? error
        : 'Unexpected error occurred';
    return {
      hasError: true,
      message,
    };
  }

  componentDidCatch(error: unknown) {
    console.error('App render error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm text-center space-y-4">
            <h1 className="text-lg font-bold text-slate-900">অ্যাপ লোড করতে সমস্যা হয়েছে</h1>
            <p className="text-sm text-slate-600">
              পৃষ্ঠাটি রিলোড করে আবার চেষ্টা করুন। সমস্যা থেকে গেলে নিচের এররটি আমাদের পাঠান।
            </p>
            <div className="text-xs font-mono bg-slate-100 text-slate-700 rounded-lg p-3 break-words text-left">
              {this.state.message}
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
              >
                পুনরায় লোড করুন
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.localStorage.removeItem('dbm_active_local_user');
                    window.localStorage.removeItem('dbm_offline_database_v1');
                    window.localStorage.removeItem('dbm_offline_database_v2_clean');
                  } catch {
                    // Ignore storage errors
                  }
                  window.location.reload();
                }}
                className="w-full py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
              >
                ক্যাশ পরিষ্কার করে আবার চালু করুন
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <DBMProvider>
        <DBMRouter />
      </DBMProvider>
    </AppErrorBoundary>
  );
}
