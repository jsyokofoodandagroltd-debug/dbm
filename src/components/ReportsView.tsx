import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { useDBM } from '../lib/dbmStore';
import { exportTableToPDF, exportToExcel } from '../lib/exportUtils';
import { formatBDT, formatNumber } from '../lib/i18n';

type ReportTab = 'sales' | 'product' | 'customer' | 'staff' | 'dues' | 'stock';

export const ReportsView: React.FC = () => {
  const { data, lang } = useDBM();
  const [tab, setTab] = useState<ReportTab>('sales');

  const productSales = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; free: number; revenue: number; profit: number }>();
    data.sales.forEach((s) => {
      s.items.forEach((it) => {
        const cur = map.get(it.productId) || { name: it.productName, qty: 0, free: 0, revenue: 0, profit: 0 };
        cur.qty += it.qty;
        cur.free += it.freeQty;
        cur.revenue += it.lineTotal;
        cur.profit += it.lineTotal - (it.qty + it.freeQty) * it.purchasePrice;
        map.set(it.productId, cur);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [data.sales]);

  const staffSales = useMemo(() => {
    const map = new Map<string, { name: string; invoices: number; sales: number; profit: number }>();
    data.sales.forEach((s) => {
      const cur = map.get(s.staffId) || { name: s.staffName, invoices: 0, sales: 0, profit: 0 };
      cur.invoices += 1;
      cur.sales += s.netTotal;
      cur.profit += s.grossProfit;
      map.set(s.staffId, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.sales - a.sales);
  }, [data.sales]);

  const handleExportExcel = () => {
    if (tab === 'sales') {
      exportToExcel(
        'Sales Report',
        data.sales.map((s) => ({
          Invoice: s.invoiceNo,
          Date: s.date,
          Customer: s.customerName,
          Staff: s.staffName,
          NetTotal: s.netTotal,
          COGS: s.cogsTotal,
          GrossProfit: s.grossProfit,
          Due: s.dueAmount,
        })),
        'DBM_Sales_Report'
      );
    } else if (tab === 'product') {
      exportToExcel('Product Sales', productSales, 'DBM_Product_Sales');
    } else if (tab === 'dues' || tab === 'customer') {
      exportToExcel(
        'Customer Dues',
        data.customers.map((c) => ({
          Shop: c.shopName,
          Owner: c.ownerName,
          Mobile: c.mobile,
          Area: c.area,
          CreditLimit: c.creditLimit,
          CurrentDue: c.currentDue,
        })),
        'DBM_Customer_Due_Report'
      );
    } else if (tab === 'stock') {
      exportToExcel(
        'Stock Report',
        data.products.map((p) => ({
          SKU: p.sku,
          Name: p.name,
          Stock: p.currentStock,
          PurchasePrice: p.purchasePrice,
          StockValue: p.currentStock * p.purchasePrice,
          Batch: p.batchNo,
          Expiry: p.expiryDate,
        })),
        'DBM_Stock_Report'
      );
    } else {
      exportToExcel('Staff Sales', staffSales, 'DBM_Staff_Report');
    }
  };

  const handleExportPDF = () => {
    if (tab === 'sales') {
      exportTableToPDF(
        'DBM - Sales & Profit Report',
        data.settings.businessName,
        ['Invoice', 'Date', 'Customer', 'Net Total', 'COGS', 'Profit', 'Due'],
        data.sales.map((s) => [s.invoiceNo, s.date, s.customerName, s.netTotal, s.cogsTotal, s.grossProfit, s.dueAmount]),
        'DBM_Sales_Report'
      );
    } else if (tab === 'stock') {
      exportTableToPDF(
        'DBM - Stock Valuation Report',
        data.settings.businessName,
        ['SKU', 'Product', 'Stock', 'Unit Cost', 'Value'],
        data.products.map((p) => [p.sku, p.name, p.currentStock, p.purchasePrice, p.currentStock * p.purchasePrice]),
        'DBM_Stock_Report'
      );
    } else {
      exportTableToPDF(
        'DBM - Customer Due Report',
        data.settings.businessName,
        ['Shop', 'Area', 'Mobile', 'Credit Limit', 'Current Due'],
        data.customers.map((c) => [c.shopName, c.area, c.mobile, c.creditLimit, c.currentDue]),
        'DBM_Due_Report'
      );
    }
  };

  const tabs: { id: ReportTab; label: string }[] = [
    { id: 'sales', label: lang === 'bn' ? 'বিক্রয় রিপোর্ট' : 'Sales' },
    { id: 'product', label: lang === 'bn' ? 'পণ্যভিত্তিক' : 'By Product' },
    { id: 'customer', label: lang === 'bn' ? 'কাস্টমারভিত্তিক' : 'By Customer' },
    { id: 'staff', label: lang === 'bn' ? 'স্টাফ পারফরম্যান্স' : 'By Staff' },
    { id: 'dues', label: lang === 'bn' ? 'বকেয়া রিপোর্ট' : 'Dues' },
    { id: 'stock', label: lang === 'bn' ? 'স্টক রিপোর্ট' : 'Stock' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto no-scrollbar w-full lg:w-auto">
          {tabs.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer shrink-0 ${
                tab === item.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full lg:w-auto">
          <button
            onClick={handleExportExcel}
            className="flex-1 lg:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Excel (.xlsx)
          </button>
          <button
            onClick={handleExportPDF}
            className="flex-1 lg:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-4 h-4" />
            PDF
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          {tab === 'sales' && (
            <table className="w-full min-w-[560px] text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Invoice</th>
                  <th className="py-2.5 px-4 font-semibold">Customer</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Net Sales</th>
                  <th className="py-2.5 px-4 font-semibold text-right">COGS</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Gross Profit</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.sales.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 px-4 font-mono">{s.invoiceNo}</td>
                    <td className="py-2.5 px-4">{s.customerName}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums font-semibold">{formatBDT(s.netTotal, lang)}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-500">{formatBDT(s.cogsTotal, lang)}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-emerald-700 font-semibold">{formatBDT(s.grossProfit, lang)}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-red-700">{formatBDT(s.dueAmount, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'product' && (
            <table className="w-full min-w-[500px] text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'পণ্য' : 'Product'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'বিক্রিত পরিমাণ' : 'Sold Qty'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'ফ্রি' : 'Free Qty'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'বিক্রয় মূল্য' : 'Revenue'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'লাভ' : 'Profit'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {productSales.map((row) => (
                  <tr key={row.name}>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{row.name}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums">{formatNumber(row.qty, lang)}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-500">{formatNumber(row.free, lang)}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums font-semibold">{formatBDT(row.revenue, lang)}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-emerald-700 font-semibold">{formatBDT(row.profit, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'staff' && (
            <table className="w-full min-w-[440px] text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'স্টাফ' : 'Staff'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'চালান সংখ্যা' : 'Invoices'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'মোট বিক্রয়' : 'Total Sales'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'মোট লাভ' : 'Gross Profit'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staffSales.map((row) => (
                  <tr key={row.name}>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{row.name}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums">{formatNumber(row.invoices, lang)}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums font-semibold">{formatBDT(row.sales, lang)}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-emerald-700 font-semibold">{formatBDT(row.profit, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {(tab === 'dues' || tab === 'customer') && (
            <table className="w-full min-w-[460px] text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'দোকান' : 'Shop'}</th>
                  <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'এলাকা' : 'Area'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'ক্রেডিট সীমা' : 'Limit'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'বর্তমান বকেয়া' : 'Due'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.customers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{c.shopName}</td>
                    <td className="py-2.5 px-4 text-slate-600">{c.area}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-500">{formatBDT(c.creditLimit, lang)}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums font-bold text-red-700">{formatBDT(c.currentDue, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'stock' && (
            <table className="w-full min-w-[520px] text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">SKU</th>
                  <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'পণ্য' : 'Product'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'স্টক' : 'Stock'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'ক্রয় মূল্য' : 'Unit Cost'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'মোট মূল্য' : 'Total Value'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.products.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 px-4 font-mono">{p.sku}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{p.nameBn}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums">{formatNumber(p.currentStock, lang)}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums">{formatBDT(p.purchasePrice, lang)}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums font-semibold">{formatBDT(p.currentStock * p.purchasePrice, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
