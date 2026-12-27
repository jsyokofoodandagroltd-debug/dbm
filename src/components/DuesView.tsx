import React, { useMemo, useState } from 'react';
import { Check, X, Wallet, Clock, ShieldCheck } from 'lucide-react';
import { useDBM } from '../lib/dbmStore';
import { formatBDT, formatDateDisplay, formatNumber, t } from '../lib/i18n';
import type { PaymentMethod } from '../types/dbm';

export const DuesView: React.FC = () => {
  const { data, lang, currentUser, recordPayment, verifyPayment } = useDBM();
  const [tab, setTab] = useState<'dues' | 'verify' | 'history'>('dues');
  const [collectCustId, setCollectCustId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [trxId, setTrxId] = useState('');
  const [reference, setReference] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const isAdmin = currentUser?.role === 'admin';

  const dueCustomers = useMemo(
    () => [...data.customers].filter((c) => c.currentDue > 0).sort((a, b) => b.currentDue - a.currentDue),
    [data.customers]
  );

  const pendingPayments = useMemo(
    () => data.payments.filter((p) => p.verificationStatus === 'pending_verification'),
    [data.payments]
  );

  const totalDue = dueCustomers.reduce((s, c) => s + c.currentDue, 0);

  const handleCollectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectCustId) return;
    setErrorMsg('');
    const res = recordPayment({
      partyType: 'customer',
      partyId: collectCustId,
      amount: Number(amount),
      method,
      trxId,
      reference,
      note: 'বকেয়া আদায়',
    });
    if ('error' in res) {
      setErrorMsg(res.error);
      return;
    }
    setCollectCustId(null);
    setAmount('');
    setTrxId('');
    setReference('');
  };

  return (
    <div className="space-y-4">
      {/* Header Summary & Segmented Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          {lang === 'bn' ? 'মোট আদায়যোগ্য বকেয়া:' : 'Total outstanding:'}{' '}
          <span className="font-bold text-red-700 tabular-nums text-sm">{formatBDT(totalDue, lang)}</span> ·{' '}
          {lang === 'bn'
            ? `যাচাই অপেক্ষমাণ: ${formatNumber(pendingPayments.length, lang)}টি`
            : `Pending MFS: ${pendingPayments.length}`}
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto no-scrollbar w-full sm:w-auto">
          <button
            onClick={() => setTab('dues')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              tab === 'dues' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {lang === 'bn' ? 'বকেয়া তালিকা' : 'Outstanding Dues'}
          </button>
          <button
            onClick={() => setTab('verify')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              tab === 'verify' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {lang === 'bn'
              ? `MFS যাচাই (${formatNumber(pendingPayments.length, lang)})`
              : `MFS Verify (${pendingPayments.length})`}
          </button>
          <button
            onClick={() => setTab('history')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              tab === 'history' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {lang === 'bn' ? 'পেমেন্ট ইতিহাস' : 'Payment History'}
          </button>
        </div>
      </div>

      {/* Outstanding Dues */}
      {tab === 'dues' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="md:hidden divide-y divide-slate-100">
            {dueCustomers.map((c) => {
              const over = c.creditLimit > 0 && c.currentDue > c.creditLimit;
              return (
                <div key={c.id} className="p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">{c.shopName}</div>
                      <div className="text-[11px] text-slate-500">
                        {c.ownerName} · {c.area}
                        {over ? (lang === 'bn' ? ' · সীমা অতিক্রম' : ' · Over limit') : ''}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">{c.mobile}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'বকেয়া' : 'Due'}</div>
                      <div className="text-sm font-bold text-red-700 tabular-nums">{formatBDT(c.currentDue, lang)}</div>
                      <div className="text-[10px] text-slate-400 tabular-nums">
                        {lang === 'bn' ? 'সীমা:' : 'Lim:'} {formatBDT(c.creditLimit, lang)}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setCollectCustId(c.id);
                      setAmount(String(c.currentDue));
                      setMethod('cash');
                      setTrxId('');
                      setReference('');
                      setErrorMsg('');
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'আদায় করুন' : 'Collect'}
                  </button>
                </div>
              );
            })}
            {dueCustomers.length === 0 && (
              <div className="py-10 text-center text-xs text-slate-500">
                {lang === 'bn' ? 'কোনো বকেয়া নেই' : 'No outstanding customer dues'}
              </div>
            )}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'দোকান ও এলাকা' : 'Shop / Area'}</th>
                  <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'মোবাইল' : 'Mobile'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'ক্রেডিট সীমা' : 'Credit Limit'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'বর্তমান বকেয়া' : 'Current Due'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dueCustomers.map((c) => {
                  const over = c.creditLimit > 0 && c.currentDue > c.creditLimit;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{c.shopName}</div>
                        <div className="text-[11px] text-slate-500">
                          {c.ownerName} · {c.area}
                          {over ? (lang === 'bn' ? ' · সীমা অতিক্রম' : ' · Over limit') : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 tabular-nums text-slate-600">{c.mobile}</td>
                      <td className="py-3 px-4 text-right tabular-nums text-slate-500">{formatBDT(c.creditLimit, lang)}</td>
                      <td className="py-3 px-4 text-right tabular-nums font-bold text-red-700">{formatBDT(c.currentDue, lang)}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            setCollectCustId(c.id);
                            setAmount(String(c.currentDue));
                            setMethod('cash');
                            setTrxId('');
                            setReference('');
                            setErrorMsg('');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          {lang === 'bn' ? 'আদায় করুন' : 'Collect'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {dueCustomers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      {lang === 'bn' ? 'কোনো বকেয়া নেই' : 'No outstanding customer dues'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manual MFS Verification Queue */}
      {tab === 'verify' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'bn'
                ? 'বিকাশ, নগদ ও ব্যাংক স্টেটমেন্ট ম্যানুয়ালি মিলিয়ে নিশ্চিত করুন। যাচাই ছাড়া কোনো পেমেন্ট স্বয়ংক্রিয়ভাবে ভেরিফায়েড দেখানো হয় না।'
                : 'Manually match TrxID against your bKash/Nagad/Bank statement before verifying. MFS payments are never auto-verified.'}
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {pendingPayments.map((p) => (
              <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    {t(p.method, lang)} · TrxID: <span className="font-mono font-semibold text-slate-900">{p.trxId || '—'}</span> ·{' '}
                    {formatDateDisplay(p.date, lang)}
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-1">
                    {p.partyName} — <span className="tabular-nums text-blue-700">{formatBDT(p.amount, lang)}</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {lang === 'bn' ? 'এন্ট্রি:' : 'Recorded by:'} {p.recordedByName}
                    {p.reference ? ` · ${p.reference}` : ''}
                  </div>
                </div>
                {isAdmin ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => verifyPayment(p.id, 'verified')}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'যাচাই নিশ্চিত করুন' : 'Verify'}
                    </button>
                    <button
                      onClick={() => verifyPayment(p.id, 'rejected')}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'বাতিল' : 'Reject'}
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-amber-700 font-medium">
                    {lang === 'bn' ? 'অ্যাডমিন অনুমোদনের অপেক্ষায়' : 'Awaiting admin confirmation'}
                  </span>
                )}
              </div>
            ))}
            {pendingPayments.length === 0 && (
              <div className="p-10 text-center text-xs text-slate-500">
                {lang === 'bn' ? 'যাচাই অপেক্ষমাণ কোনো MFS পেমেন্ট নেই' : 'No pending MFS payments'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Payment History */}
      {tab === 'history' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="md:hidden divide-y divide-slate-100">
            {data.payments.map((p) => (
              <div key={p.id} className="p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 truncate">{p.partyName}</span>
                  <span className="font-bold tabular-nums text-slate-900 shrink-0">{formatBDT(p.amount, lang)}</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="truncate">
                    {formatDateDisplay(p.date, lang)} · {t(p.method, lang)}{p.trxId ? ` · ${p.trxId}` : ''}
                  </span>
                  <span
                    className={`font-medium whitespace-nowrap ${
                      p.verificationStatus === 'verified'
                        ? 'text-emerald-700'
                        : p.verificationStatus === 'rejected'
                        ? 'text-red-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {t(p.verificationStatus, lang)}
                  </span>
                </div>
              </div>
            ))}
            {data.payments.length === 0 && (
              <div className="py-10 text-center text-xs text-slate-500">
                {lang === 'bn' ? 'কোনো পেমেন্ট ইতিহাস নেই' : 'No payment records yet'}
              </div>
            )}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                  <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'দোকান / পার্টি' : 'Party'}</th>
                  <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'মাধ্যম ও TrxID' : 'Method / TrxID'}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'পরিমাণ' : 'Amount'}</th>
                  <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 px-4 whitespace-nowrap text-slate-600">{formatDateDisplay(p.date, lang)}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{p.partyName}</td>
                    <td className="py-2.5 px-4 text-slate-600">
                      {t(p.method, lang)} {p.trxId ? `· ${p.trxId}` : ''}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-slate-900">{formatBDT(p.amount, lang)}</td>
                    <td className={`py-2.5 px-4 font-medium whitespace-nowrap ${
                      p.verificationStatus === 'verified'
                        ? 'text-emerald-700'
                        : p.verificationStatus === 'rejected'
                        ? 'text-red-700'
                        : 'text-amber-700'
                    }`}>
                      {t(p.verificationStatus, lang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Collect Due Modal */}
      {collectCustId && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-hidden">
          <form onSubmit={handleCollectSubmit} className="bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-2xl w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-bold text-slate-900">
                {lang === 'bn' ? 'বকেয়া আদায়' : 'Record Collection'}
              </h3>
              <button type="button" onClick={() => setCollectCustId(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 space-y-3 text-sm overflow-y-auto flex-1">
              <div className="text-xs text-slate-600">
                {data.customers.find((c) => c.id === collectCustId)?.shopName}
              </div>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'আদায়ের পরিমাণ (৳) *' : 'Amount (৳) *'}</span>
                <input required type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums font-semibold" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'পেমেন্ট মাধ্যম' : 'Method'}</span>
                <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                  <option value="cash">{t('cash', lang)}</option>
                  <option value="bkash">{t('bkash', lang)}</option>
                  <option value="nagad">{t('nagad', lang)}</option>
                  <option value="bank">{t('bank', lang)}</option>
                </select>
              </label>
              {method !== 'cash' && (
                <>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">TrxID *</span>
                    <input required value={trxId} onChange={(e) => setTrxId(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg font-mono" />
                  </label>
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 p-2 rounded-lg">
                    {lang === 'bn'
                      ? 'এই পেমেন্ট যাচাই অপেক্ষমাণ হিসেবে সংরক্ষিত হবে। অ্যাডমিন নিশ্চিত করলেই বকেয়া সমন্বয় হবে।'
                      : 'Saved as Pending Verification. Balance updates after admin confirmation.'}
                  </p>
                </>
              )}
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'রেফারেন্স / নোট' : 'Reference / Note'}</span>
                <input value={reference} onChange={(e) => setReference(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
              </label>
              {errorMsg && <div className="text-xs text-red-700 font-medium">{errorMsg}</div>}
            </div>
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-2 shrink-0 pb-safe">
              <button type="button" onClick={() => setCollectCustId(null)} className="px-4 py-2.5 sm:py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg cursor-pointer">
                {t('cancel', lang)}
              </button>
              <button type="submit" className="px-4 py-2.5 sm:py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer">
                {t('save', lang)}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
