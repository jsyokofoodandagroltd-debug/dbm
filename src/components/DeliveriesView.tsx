import React, { useMemo, useState } from 'react';
import { Truck, CheckCircle2, X } from 'lucide-react';
import { useDBM } from '../lib/dbmStore';
import { formatBDT, formatDateDisplay, formatNumber, t } from '../lib/i18n';
import type { Delivery, DeliveryStatus } from '../types/dbm';

export const DeliveriesView: React.FC = () => {
  const { data, lang, currentUser, updateDelivery } = useDBM();
  const [filter, setFilter] = useState<'all' | DeliveryStatus>('all');
  const [editing, setEditing] = useState<Delivery | null>(null);
  const [status, setStatus] = useState<DeliveryStatus>('delivered');
  const [deliveredQty, setDeliveredQty] = useState('0');
  const [paymentCollected, setPaymentCollected] = useState('0');
  const [deliveryExpense, setDeliveryExpense] = useState('0');
  const [proofNote, setProofNote] = useState('');

  const visible = useMemo(() => {
    const role = currentUser?.role || 'admin';
    return data.deliveries.filter((d) => {
      if (role === 'delivery' && d.assignedToUid !== currentUser?.uid) return false;
      if (filter !== 'all' && d.status !== filter) return false;
      return true;
    });
  }, [data.deliveries, currentUser, filter]);

  const openModal = (d: Delivery) => {
    setEditing(d);
    setStatus(d.status === 'pending' ? 'delivered' : d.status);
    setDeliveredQty(String(d.deliveredQty || d.orderedQty));
    setPaymentCollected(String(d.paymentCollected || 0));
    setDeliveryExpense(String(d.deliveryExpense || 0));
    setProofNote(d.proofNote || '');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateDelivery(editing.id, {
      status,
      deliveredQty: Number(deliveredQty) || 0,
      paymentCollected: Number(paymentCollected) || 0,
      deliveryExpense: Number(deliveryExpense) || 0,
      proofNote,
    });
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          {formatNumber(visible.length, lang)} {lang === 'bn' ? 'টি ডেলিভারি চালান' : 'challans'}
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto no-scrollbar w-full sm:w-auto">
          {(['all', 'pending', 'partial', 'delivered', 'failed'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`flex-1 sm:flex-initial px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                filter === s ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {s === 'all' ? (lang === 'bn' ? 'সব' : 'All') : t(s, lang)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
        {visible.map((d) => (
          <div key={d.id} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-mono font-semibold text-slate-900">{d.challanNo}</span>
                <span
                  className={`font-semibold ${
                    d.status === 'delivered'
                      ? 'text-emerald-700'
                      : d.status === 'failed'
                      ? 'text-red-700'
                      : 'text-amber-700'
                  }`}
                >
                  {t(d.status, lang)}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 mt-1.5">{d.customerName}</h3>
              <div className="text-xs text-slate-500 mt-0.5">
                {d.customerArea} · {d.customerMobile}
              </div>
              <div className="text-xs text-slate-600 mt-2 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-slate-400" />
                {d.assignedToName} · {formatDateDisplay(d.date, lang)}
              </div>
              <div className="mt-2 pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-400">{lang === 'bn' ? 'পরিমাণ:' : 'Qty:'}</span>{' '}
                  <span className="font-semibold tabular-nums">
                    {formatNumber(d.deliveredQty, lang)} / {formatNumber(d.orderedQty, lang)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">{lang === 'bn' ? 'আদায়:' : 'Collected:'}</span>{' '}
                  <span className="font-semibold tabular-nums text-emerald-700">
                    {formatBDT(d.paymentCollected, lang)}
                  </span>
                </div>
              </div>
              {d.proofNote && (
                <p className="mt-2 text-[11px] text-slate-500 italic">{d.proofNote}</p>
              )}
            </div>

            <button
              onClick={() => openModal(d)}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'ডেলিভারি আপডেট / নিশ্চিত করুন' : 'Update Delivery'}
            </button>
          </div>
        ))}
        {visible.length === 0 && (
          <div className="col-span-full bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
            {lang === 'bn' ? 'কোনো ডেলিভারি চালান পাওয়া যায়নি' : 'No delivery challans found'}
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-hidden">
          <form onSubmit={handleSave} className="bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">{editing.challanNo} — {editing.customerName}</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400 cursor-pointer shrink-0"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 sm:p-5 space-y-3 text-sm overflow-y-auto flex-1">
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'অবস্থা' : 'Status'}</span>
                <select value={status} onChange={(e) => setStatus(e.target.value as DeliveryStatus)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                  <option value="pending">{t('pending', lang)}</option>
                  <option value="partial">{t('partial', lang)}</option>
                  <option value="delivered">{t('delivered', lang)}</option>
                  <option value="failed">{t('failed', lang)}</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label>
                  <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ডেলিভারি পরিমাণ' : 'Delivered Qty'}</span>
                  <input type="number" min="0" value={deliveredQty} onChange={(e) => setDeliveredQty(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
                </label>
                <label>
                  <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'আদায়কৃত টাকা (৳)' : 'Collected (৳)'}</span>
                  <input type="number" min="0" value={paymentCollected} onChange={(e) => setPaymentCollected(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
                </label>
              </div>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ডেলিভারি খরচ (৳)' : 'Delivery Expense (৳)'}</span>
                <input type="number" min="0" value={deliveryExpense} onChange={(e) => setDeliveryExpense(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'প্রমাণ / নোট' : 'Proof of Delivery Note'}</span>
                <input value={proofNote} onChange={(e) => setProofNote(e.target.value)} placeholder={lang === 'bn' ? 'যেমন: স্বাক্ষরসহ রিসিভড' : 'e.g. Signed by shop owner'} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
              </label>
            </div>
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-2 shrink-0 pb-safe">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2.5 sm:py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg cursor-pointer">{t('cancel', lang)}</button>
              <button type="submit" className="px-4 py-2.5 sm:py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg cursor-pointer">{t('save', lang)}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
