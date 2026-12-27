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

  const renderScreen = () => {
    switch (activeScreen) {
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
    <AppShell activeScreen={activeScreen} onNavigate={setActiveScreen}>
      {renderScreen()}
    </AppShell>
  );
};

export default function App() {
  return (
    <DBMProvider>
      <DBMRouter />
    </DBMProvider>
  );
}
