import React, { useMemo, useState } from 'react';
import { Search, Printer, RotateCcw, X } from 'lucide-react';
import { useDBM } from '../lib/dbmStore';
import { formatBDT, formatDateDisplay, t } from '../lib/i18n';
import { InvoiceModal } from './InvoiceModal';
import type { Sale } from '../types/dbm';

export const SalesView: React.FC = () => {
  const { data, lang, recordReturn } = useDBM();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'cash' | 'partial' | 'credit'>('all');
  const [invoiceSale, setInvoiceSale] = useState<Sale | null>(null);
  const [returnSale, setReturnSale] = useState<Sale | null>(null);
  const [retProdId, setRetProdId] = useState('');
  const [retQty, setRetQty] = useState('1');
  const [retReason, setRetReason] = useState('ক্ষতিগ্রস্ত/ফেরত পণ্য');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.sales.filter((s) => {
      if (typeFilter !== 'all' && s.saleType !== typeFilter) return false;
      if (!q) return true;
      return (
        s.invoiceNo.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        s.staffName.toLowerCase().includes(q)
      );
    });
  }, [data.sales, search, typeFilter]);

  const handleReturnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnSale) return;
    const line = returnSale.items.find((i) => i.productId === retProdId) || returnSale.items[0];
    if (!line) return;
    const qty = Math.max(1, Number(retQty) || 1);
    recordReturn({
      returnType: 'sale_return',
      referenceNo: returnSale.invoiceNo,
      partyId: returnSale.customerId,
      productId: line.productId,
      qty,
      amount: qty * line.unitPrice,
      reason: retReason,
    });
    setReturnSale(null);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'bn' ? 'চালান নং, দোকান বা স্টাফ খুঁজুন...' : 'Search invoice, shop, or staff...'}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto no-scrollbar w-full sm:w-auto">
          {(['all', 'cash', 'partial', 'credit'] as const).map((k) => (
            <button
              key={k}
              onClick={() => setTypeFilter(k)}
              className={`flex-1 sm:flex-initial px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                typeFilter === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {k === 'all'
                ? lang === 'bn' ? 'সব' : 'All'
                : k === 'cash'
                ? lang === 'bn' ? 'নগদ' : 'Cash'
                : k === 'partial'
                ? lang === 'bn' ? 'আংশিক' : 'Partial'
                : lang === 'bn' ? 'বাকি' : 'Credit'}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Mobile card list */}
        <div className="md:hidden divide-y divide-slate-100">
          {filtered.map((s) => (
            <div key={s.id} className="p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-slate-900">{s.invoiceNo}</div>
                  <div className="text-sm font-bold text-slate-900 truncate mt-0.5">{s.customerName}</div>
                  <div className="text-[11px] text-slate-500">
                    {formatDateDisplay(s.date, lang)} · {s.staffName}
                  </div>
                </div>
                <span className="text-[11px] text-slate-500 whitespace-nowrap">{t(s.syncStatus, lang)}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-slate-100 text-xs">
                <div>
                  <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'বিল' : 'Total'}</div>
                  <div className="font-bold tabular-nums text-slate-900">{formatBDT(s.netTotal, lang)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'বাকি' : 'Due'}</div>
                  <div className="font-semibold tabular-nums text-red-700">{s.dueAmount > 0 ? formatBDT(s.dueAmount, lang) : '—'}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'লাভ' : 'Profit'}</div>
                  <div className="font-semibold tabular-nums text-emerald-700">{formatBDT(s.grossProfit, lang)}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => setInvoiceSale(s)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'চালান / PDF' : 'Invoice / PDF'}
                </button>
                <button
                  onClick={() => {
                    setReturnSale(s);
                    setRetProdId(s.items[0]?.productId || '');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'রিটার্ন' : 'Return'}
                </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="py-10 text-center text-xs text-slate-500">
              {lang === 'bn' ? 'কোনো বিক্রয় চালান পাওয়া যায়নি' : 'No sales invoices found'}
            </div>
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'চালান ও তারিখ' : 'Invoice / Date'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'দোকান' : 'Shop'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'স্টাফ' : 'Staff'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'মোট বিল' : 'Net Total'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'বাকি' : 'Due'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'মোট লাভ' : 'Profit'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'সিঙ্ক' : 'Sync'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-mono font-semibold text-slate-900">{s.invoiceNo}</div>
                    <div className="text-[11px] text-slate-500">{formatDateDisplay(s.date, lang)}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{s.customerName}</div>
                    <div className="text-[11px] text-slate-500">{s.customerArea}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{s.staffName}</td>
                  <td className="py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap">
                    {formatBDT(s.netTotal, lang)}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap text-red-700 font-medium">
                    {s.dueAmount > 0 ? formatBDT(s.dueAmount, lang) : '—'}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap text-emerald-700 font-medium">
                    {formatBDT(s.grossProfit, lang)}
                  </td>
                  <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{t(s.syncStatus, lang)}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      onClick={() => setInvoiceSale(s)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'চালান' : 'PDF'}
                    </button>
                    <button
                      onClick={() => {
                        setReturnSale(s);
                        setRetProdId(s.items[0]?.productId || '');
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 ml-1 text-slate-600 hover:bg-slate-200 rounded-md cursor-pointer"
                      title={lang === 'bn' ? 'বিক্রয় রিটার্ন' : 'Sale Return'}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {invoiceSale && <InvoiceModal sale={invoiceSale} onClose={() => setInvoiceSale(null)} />}

      {returnSale && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-hidden">
          <form onSubmit={handleReturnSubmit} className="bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">
                {lang === 'bn' ? 'বিক্রয় রিটার্ন' : 'Sales Return'} · {returnSale.invoiceNo}
              </h3>
              <button type="button" onClick={() => setReturnSale(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 space-y-3 text-sm overflow-y-auto flex-1">
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'পণ্য নির্বাচন' : 'Product'}</span>
                <select value={retProdId} onChange={(e) => setRetProdId(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                  {returnSale.items.map((it) => (
                    <option key={it.productId} value={it.productId}>
                      {it.productName} ({it.qty} × ৳{it.unitPrice})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ফেরত পরিমাণ' : 'Return Quantity'}</span>
                <input type="number" min="1" value={retQty} onChange={(e) => setRetQty(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'কারণ' : 'Reason'}</span>
                <input value={retReason} onChange={(e) => setRetReason(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
              </label>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setReturnSale(null)} className="px-4 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg cursor-pointer">
                {t('cancel', lang)}
              </button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer">
                {lang === 'bn' ? 'রিটার্ন সংরক্ষণ' : 'Record Return'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
