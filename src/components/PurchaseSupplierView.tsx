import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useDBM } from '../lib/dbmStore';
import { formatBDT, formatDateDisplay, t } from '../lib/i18n';
import type { PaymentMethod } from '../types/dbm';

export const PurchasesView: React.FC = () => {
  const { data, lang, createPurchase } = useDBM();
  const [modalOpen, setModalOpen] = useState(false);
  const [supplierId, setSupplierId] = useState(data.suppliers[0]?.id || '');
  const [productId, setProductId] = useState(data.products[0]?.id || '');
  const [qty, setQty] = useState('10');
  const [unitCost, setUnitCost] = useState(String(data.products[0]?.purchasePrice || 0));
  const [paidAmount, setPaidAmount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank');
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createPurchase({
      supplierId,
      items: [{ productId, qty: Number(qty) || 0, unitCost: Number(unitCost) || 0 }],
      paidAmount: Number(paidAmount) || 0,
      paymentMethod,
      note,
    });
    if (!('error' in res)) {
      setModalOpen(false);
      setNote('');
    }
  };

  const totalCost = (Number(qty) || 0) * (Number(unitCost) || 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          {lang === 'bn' ? 'মোট ক্রয়:' : 'Total purchases:'}{' '}
          <span className="font-bold text-slate-900 tabular-nums">
            {formatBDT(data.purchases.reduce((s, p) => s + p.totalAmount, 0), lang)}
          </span>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          {lang === 'bn' ? 'নতুন ক্রয় চালান' : 'New Purchase'}
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="md:hidden divide-y divide-slate-100">
          {data.purchases.map((p) => (
            <div key={p.id} className="p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-slate-900">{p.invoiceNo}</span>
                <span className="text-[11px] text-slate-500">{formatDateDisplay(p.date, lang)}</span>
              </div>
              <div className="text-sm font-medium text-slate-900 truncate">{p.supplierName}</div>
              <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-slate-100 text-xs">
                <div>
                  <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'মোট' : 'Total'}</div>
                  <div className="font-bold tabular-nums">{formatBDT(p.totalAmount, lang)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'পরিশোধ' : 'Paid'}</div>
                  <div className="font-semibold tabular-nums text-emerald-700">{formatBDT(p.paidAmount, lang)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'বাকি' : 'Due'}</div>
                  <div className="font-semibold tabular-nums text-red-700">{formatBDT(p.dueAmount, lang)}</div>
                </div>
              </div>
            </div>
          ))}
          {data.purchases.length === 0 && (
            <div className="py-10 text-center text-xs text-slate-500">
              {lang === 'bn' ? 'কোনো ক্রয় চালান নেই' : 'No purchase invoices yet'}
            </div>
          )}
        </div>
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'চালান ও তারিখ' : 'Invoice / Date'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'সরবরাহকারী' : 'Supplier'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'মোট বিল' : 'Total'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'পরিশোধ' : 'Paid'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'বাকি' : 'Due'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.purchases.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4">
                    <div className="font-mono font-semibold text-slate-900">{p.invoiceNo}</div>
                    <div className="text-[11px] text-slate-500">{formatDateDisplay(p.date, lang)}</div>
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900">{p.supplierName}</td>
                  <td className="py-3 px-4 text-right tabular-nums font-semibold">{formatBDT(p.totalAmount, lang)}</td>
                  <td className="py-3 px-4 text-right tabular-nums text-emerald-700">{formatBDT(p.paidAmount, lang)}</td>
                  <td className="py-3 px-4 text-right tabular-nums text-red-700 font-medium">{formatBDT(p.dueAmount, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-hidden">
          <form onSubmit={handleSubmit} className="bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-2xl w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-bold text-slate-900">{lang === 'bn' ? 'নতুন ক্রয় এন্ট্রি' : 'New Purchase Entry'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 sm:p-5 space-y-3 text-sm overflow-y-auto flex-1">
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'সরবরাহকারী' : 'Supplier'}</span>
                <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                  {data.suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.company}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'পণ্য' : 'Product'}</span>
                <select
                  value={productId}
                  onChange={(e) => {
                    setProductId(e.target.value);
                    const p = data.products.find((x) => x.id === e.target.value);
                    if (p) setUnitCost(String(p.purchasePrice));
                  }}
                  className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {data.products.map((p) => (
                    <option key={p.id} value={p.id}>{p.nameBn}</option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label>
                  <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'পরিমাণ' : 'Qty'}</span>
                  <input required type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
                </label>
                <label>
                  <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ক্রয় দর (৳)' : 'Unit Cost (৳)'}</span>
                  <input required type="number" min="0" step="0.01" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
                </label>
              </div>
              <div className="text-xs bg-slate-50 p-2.5 rounded-lg flex justify-between">
                <span>{lang === 'bn' ? 'মোট ক্রয় মূল্য' : 'Total Cost'}</span>
                <span className="font-bold tabular-nums">{formatBDT(totalCost, lang)}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label>
                  <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'পরিশোধ (৳)' : 'Paid (৳)'}</span>
                  <input type="number" min="0" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
                </label>
                <label>
                  <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'মাধ্যম' : 'Method'}</span>
                  <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                    <option value="bank">{t('bank', lang)}</option>
                    <option value="cash">{t('cash', lang)}</option>
                    <option value="bkash">{t('bkash', lang)}</option>
                    <option value="nagad">{t('nagad', lang)}</option>
                  </select>
                </label>
              </div>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'নোট' : 'Note'}</span>
                <input value={note} onChange={(e) => setNote(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
              </label>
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

export const SuppliersView: React.FC = () => {
  const { data, lang, saveSupplier, recordPayment } = useDBM();
  const [modalOpen, setModalOpen] = useState(false);
  const [paySupId, setPaySupId] = useState<string | null>(null);
  const [payAmt, setPayAmt] = useState('');
  const [payTrx, setPayTrx] = useState('');
  const [form, setForm] = useState({ name: '', company: '', mobile: '', address: '', previousDue: '0' });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveSupplier({ ...form, previousDue: Number(form.previousDue) || 0 });
    setModalOpen(false);
    setForm({ name: '', company: '', mobile: '', address: '', previousDue: '0' });
  };

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paySupId) return;
    recordPayment({
      partyType: 'supplier',
      partyId: paySupId,
      amount: Number(payAmt),
      method: payTrx ? 'bank' : 'cash',
      trxId: payTrx || undefined,
      note: 'সরবরাহকারী পরিশোধ',
    });
    setPaySupId(null);
    setPayAmt('');
    setPayTrx('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          {lang === 'bn' ? 'মোট সরবরাহকারী পাওনা:' : 'Total payable:'}{' '}
          <span className="font-bold text-red-700 tabular-nums">
            {formatBDT(data.suppliers.reduce((s, x) => s + Math.max(0, x.currentDue), 0), lang)}
          </span>
        </div>
        <button onClick={() => setModalOpen(true)} className="flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap">
          <Plus className="w-4 h-4" />
          {lang === 'bn' ? 'নতুন সরবরাহকারী' : 'Add Supplier'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        {data.suppliers.map((s) => (
          <div key={s.id} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">{s.company}</h3>
              <div className="text-xs text-slate-600 mt-0.5 truncate">{s.name} · {s.mobile}</div>
              <div className="text-xs text-slate-400 mt-0.5 truncate">{s.address}</div>
            </div>
            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
              <div>
                <div className="text-[11px] text-slate-500">{lang === 'bn' ? 'পাওনা' : 'Payable'}</div>
                <div className="text-base font-bold text-red-700 tabular-nums">{formatBDT(s.currentDue, lang)}</div>
              </div>
              {s.currentDue > 0 && (
                <button
                  onClick={() => { setPaySupId(s.id); setPayAmt(String(s.currentDue)); }}
                  className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer"
                >
                  {lang === 'bn' ? 'পরিশোধ' : 'Pay'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-hidden">
          <form onSubmit={handleSave} className="bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-bold text-slate-900">{lang === 'bn' ? 'নতুন সরবরাহকারী' : 'Add Supplier'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 sm:p-5 space-y-3 text-sm overflow-y-auto flex-1">
              <input required placeholder={lang === 'bn' ? 'কোম্পানির নাম *' : 'Company Name *'} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
              <input required placeholder={lang === 'bn' ? 'প্রতিনিধির নাম *' : 'Contact Name *'} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
              <input required placeholder={lang === 'bn' ? 'মোবাইল *' : 'Mobile *'} value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
              <input placeholder={lang === 'bn' ? 'ঠিকানা' : 'Address'} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
              <input type="number" placeholder={lang === 'bn' ? 'পূর্বের পাওনা (৳)' : 'Opening Payable (৳)'} value={form.previousDue} onChange={(e) => setForm({ ...form, previousDue: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
            </div>
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-2 shrink-0 pb-safe">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2.5 sm:py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg cursor-pointer">{t('cancel', lang)}</button>
              <button type="submit" className="px-4 py-2.5 sm:py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg cursor-pointer">{t('save', lang)}</button>
            </div>
          </form>
        </div>
      )}

      {paySupId && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-hidden">
          <form onSubmit={handlePay} className="bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-bold text-slate-900">{lang === 'bn' ? 'সরবরাহকারীকে পরিশোধ' : 'Pay Supplier'}</h3>
              <button type="button" onClick={() => setPaySupId(null)} className="text-slate-400 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 sm:p-5 space-y-3 text-sm overflow-y-auto flex-1">
              <input required type="number" min="1" placeholder="Amount (৳)" value={payAmt} onChange={(e) => setPayAmt(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
              <input placeholder={lang === 'bn' ? 'ব্যাংক/TrxID (ঐচ্ছিক, নগদ হলে খালি রাখুন)' : 'Bank/TrxID (leave blank for Cash)'} value={payTrx} onChange={(e) => setPayTrx(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono" />
            </div>
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-2 shrink-0 pb-safe">
              <button type="button" onClick={() => setPaySupId(null)} className="px-4 py-2.5 sm:py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg cursor-pointer">{t('cancel', lang)}</button>
              <button type="submit" className="px-4 py-2.5 sm:py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg cursor-pointer">{t('save', lang)}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
