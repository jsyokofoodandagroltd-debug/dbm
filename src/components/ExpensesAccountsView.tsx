import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useDBM } from '../lib/dbmStore';
import { formatBDT, formatDateDisplay, t } from '../lib/i18n';
import type { ExpenseCategory, PaymentMethod } from '../types/dbm';

export const ExpensesView: React.FC = () => {
  const { data, lang, currentUser, addExpense, deleteExpense } = useDBM();
  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState<ExpenseCategory>('fuel');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [note, setNote] = useState('');

  const total = data.expenses.reduce((s, e) => s + e.amount, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addExpense({ category, amount: Number(amount), paymentMethod, note });
    setModalOpen(false);
    setAmount('');
    setNote('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          {lang === 'bn' ? 'মোট পরিচালন খরচ:' : 'Total operating expenses:'}{' '}
          <span className="font-bold text-slate-900 tabular-nums">{formatBDT(total, lang)}</span>
        </div>
        <button onClick={() => setModalOpen(true)} className="flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap">
          <Plus className="w-4 h-4" />
          {lang === 'bn' ? 'খরচ যোগ করুন' : 'Add Expense'}
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="md:hidden divide-y divide-slate-100">
          {data.expenses.map((e) => (
            <div key={e.id} className="p-3.5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900">{t(e.category, lang)}</div>
                <div className="text-xs text-slate-600 mt-0.5 break-words">{e.note}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {formatDateDisplay(e.date, lang)} · {t(e.paymentMethod, lang)}
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <div className="text-sm font-bold tabular-nums text-slate-900">{formatBDT(e.amount, lang)}</div>
                {currentUser?.role === 'admin' && (
                  <button onClick={() => deleteExpense(e.id)} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
          {data.expenses.length === 0 && (
            <div className="py-10 text-center text-xs text-slate-500">
              {lang === 'bn' ? 'কোনো খরচ এন্ট্রি নেই' : 'No expenses recorded'}
            </div>
          )}
        </div>
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'খাত' : 'Category'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'বিবরণ' : 'Note'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'মাধ্যম' : 'Method'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'পরিমাণ' : 'Amount'}</th>
                {currentUser?.role === 'admin' && <th className="py-2.5 px-4 w-10"></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.expenses.map((e) => (
                <tr key={e.id}>
                  <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">{formatDateDisplay(e.date, lang)}</td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{t(e.category, lang)}</td>
                  <td className="py-2.5 px-4 text-slate-600">{e.note}</td>
                  <td className="py-2.5 px-4 text-slate-500">{t(e.paymentMethod, lang)}</td>
                  <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-slate-900">{formatBDT(e.amount, lang)}</td>
                  {currentUser?.role === 'admin' && (
                    <td className="py-2.5 px-4 text-right">
                      <button onClick={() => deleteExpense(e.id)} className="text-slate-400 hover:text-red-600 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-hidden">
          <form onSubmit={handleSubmit} className="bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-bold text-slate-900">{lang === 'bn' ? 'নতুন খরচ এন্ট্রি' : 'Add Expense'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 sm:p-5 space-y-3 text-sm overflow-y-auto flex-1">
              <select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)} className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                {(['rent', 'salary', 'transport', 'fuel', 'delivery', 'electricity', 'other'] as ExpenseCategory[]).map((c) => (
                  <option key={c} value={c}>{t(c, lang)}</option>
                ))}
              </select>
              <input required type="number" min="1" placeholder={lang === 'bn' ? 'পরিমাণ (৳) *' : 'Amount (৳) *'} value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)} className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                <option value="cash">{t('cash', lang)}</option>
                <option value="bkash">{t('bkash', lang)}</option>
                <option value="nagad">{t('nagad', lang)}</option>
                <option value="bank">{t('bank', lang)}</option>
              </select>
              <input required placeholder={lang === 'bn' ? 'বিবরণ *' : 'Description *'} value={note} onChange={(e) => setNote(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
            </div>
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-2 shrink-0 pb-safe">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2.5 sm:py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg cursor-pointer">{t('cancel', lang)}</button>
              <button type="submit" className="px-4 py-2.5 sm:py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg cursor-pointer">{t('save', lang)}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const AccountsView: React.FC = () => {
  const { data, lang } = useDBM();

  const summary = useMemo(() => {
    const netSales = data.sales.reduce((s, x) => s + x.netTotal, 0);
    const cogs = data.sales.reduce((s, x) => s + x.cogsTotal, 0);
    const grossProfit = netSales - cogs;
    const operatingExpenses = data.expenses.reduce((s, x) => s + x.amount, 0);
    const netProfit = grossProfit - operatingExpenses;

    const receivables = data.customers.reduce((s, c) => s + Math.max(0, c.currentDue), 0);
    const payables = data.suppliers.reduce((s, sup) => s + Math.max(0, sup.currentDue), 0);

    const calcChannel = (method: PaymentMethod) => {
      const inflow = data.payments
        .filter((p) => p.partyType === 'customer' && p.method === method && p.verificationStatus === 'verified')
        .reduce((s, p) => s + p.amount, 0);
      const supplierOut = data.payments
        .filter((p) => p.partyType === 'supplier' && p.method === method && p.verificationStatus === 'verified')
        .reduce((s, p) => s + p.amount, 0);
      const expOut = data.expenses
        .filter((e) => e.paymentMethod === method)
        .reduce((s, e) => s + e.amount, 0);
      return { inflow, outflow: supplierOut + expOut, balance: inflow - supplierOut - expOut };
    };

    return {
      netSales,
      cogs,
      grossProfit,
      operatingExpenses,
      netProfit,
      receivables,
      payables,
      cash: calcChannel('cash'),
      bkash: calcChannel('bkash'),
      nagad: calcChannel('nagad'),
      bank: calcChannel('bank'),
    };
  }, [data]);

  const books = [
    { name: lang === 'bn' ? 'ক্যাশ বুক' : 'Cash Book', ...summary.cash },
    { name: lang === 'bn' ? 'বিকাশ হিসাব' : 'bKash Account', ...summary.bkash },
    { name: lang === 'bn' ? 'নগদ হিসাব' : 'Nagad Account', ...summary.nagad },
    { name: lang === 'bn' ? 'ব্যাংক বুক' : 'Bank Book', ...summary.bank },
  ];

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Profit & Loss Statement */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
        <h3 className="text-sm font-bold text-slate-900 mb-4">
          {lang === 'bn' ? 'লাভ-ক্ষতি হিসাব (Profit & Loss Statement)' : 'Profit & Loss Statement'}
        </h3>
        <div className="space-y-2.5 text-xs sm:text-sm max-w-xl">
          <div className="flex items-start justify-between gap-3">
            <span className="text-slate-600">{lang === 'bn' ? 'মোট নিট বিক্রয় (Net Sales)' : 'Net Sales Revenue'}</span>
            <span className="tabular-nums font-semibold shrink-0">{formatBDT(summary.netSales, lang)}</span>
          </div>
          <div className="flex items-start justify-between gap-3 text-slate-600">
            <span>{lang === 'bn' ? 'বাদ: বিক্রিত পণ্যের ক্রয়মূল্য (COGS)' : 'Less: Cost of Goods Sold (COGS)'}</span>
            <span className="tabular-nums text-red-700 shrink-0">- {formatBDT(summary.cogs, lang)}</span>
          </div>
          <div className="flex items-start justify-between gap-3 border-t border-slate-200 pt-2.5 font-semibold text-slate-900">
            <span>{lang === 'bn' ? 'মোট লাভ (Gross Profit)' : 'Gross Profit'}</span>
            <span className="tabular-nums text-emerald-700 shrink-0">{formatBDT(summary.grossProfit, lang)}</span>
          </div>
          <div className="flex items-start justify-between gap-3 text-slate-600">
            <span>{lang === 'bn' ? 'বাদ: পরিচালন খরচ' : 'Less: Operating Expenses'}</span>
            <span className="tabular-nums text-red-700 shrink-0">- {formatBDT(summary.operatingExpenses, lang)}</span>
          </div>
          <div className="flex items-start justify-between gap-3 border-t border-slate-300 pt-3 text-sm sm:text-base font-bold text-slate-900">
            <span>{lang === 'bn' ? 'নিট মুনাফা (Net Profit)' : 'Net Profit'}</span>
            <span className={`tabular-nums shrink-0 ${summary.netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
              {formatBDT(summary.netProfit, lang)}
            </span>
          </div>
        </div>
      </div>

      {/* Cash / Bank / MFS Books */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {books.map((b) => (
          <div key={b.name} className="bg-white border border-slate-200 rounded-xl p-4 min-w-0">
            <div className="text-xs font-semibold text-slate-500">{b.name}</div>
            <div className="text-lg sm:text-xl font-bold text-slate-900 tabular-nums mt-1.5 truncate">{formatBDT(b.balance, lang)}</div>
            <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] flex flex-wrap justify-between gap-2 text-slate-500">
              <span>{lang === 'bn' ? 'জমা:' : 'In:'} {formatBDT(b.inflow, lang)}</span>
              <span>{lang === 'bn' ? 'খরচ:' : 'Out:'} {formatBDT(b.outflow, lang)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Receivables vs Payables */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500">{lang === 'bn' ? 'কাস্টমারদের কাছে পাওনা (Receivables)' : 'Customer Receivables'}</div>
          <div className="text-xl sm:text-2xl font-bold text-blue-700 tabular-nums mt-1">{formatBDT(summary.receivables, lang)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500">{lang === 'bn' ? 'সরবরাহকারীদের দেনা (Payables)' : 'Supplier Payables'}</div>
          <div className="text-xl sm:text-2xl font-bold text-red-700 tabular-nums mt-1">{formatBDT(summary.payables, lang)}</div>
        </div>
      </div>
    </div>
  );
};
