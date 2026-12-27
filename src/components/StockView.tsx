import React, { useState } from 'react';
import { ArrowDownUp, AlertTriangle, X } from 'lucide-react';
import { useDBM } from '../lib/dbmStore';
import { formatBDT, formatDateDisplay, formatNumber, t } from '../lib/i18n';
import type { StockMovementType } from '../types/dbm';

export const StockView: React.FC = () => {
  const { data, lang, adjustStock } = useDBM();
  const [modalOpen, setModalOpen] = useState(false);
  const [productId, setProductId] = useState(data.products[0]?.id || '');
  const [type, setType] = useState<StockMovementType>('damage');
  const [qty, setQty] = useState('1');
  const [reason, setReason] = useState('');

  const handleAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(qty) || 0;
    if (num === 0) return;
    adjustStock(productId, type, num, reason || type);
    setModalOpen(false);
    setReason('');
    setQty('1');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          {lang === 'bn' ? 'মোট স্টক মূল্য:' : 'Total stock value:'}{' '}
          <span className="font-bold text-slate-900 tabular-nums">
            {formatBDT(data.products.reduce((s, p) => s + Math.max(0, p.currentStock) * p.purchasePrice, 0), lang)}
          </span>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
        >
          <ArrowDownUp className="w-4 h-4" />
          {lang === 'bn' ? 'স্টক সমন্বয় / ড্যামেজ এন্ট্রি' : 'Adjust Stock / Damage'}
        </button>
      </div>

      {/* Current Stock Overview */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 text-sm font-bold text-slate-900">
          {lang === 'bn' ? 'বর্তমান স্টক, ব্যাচ ও মেয়াদ' : 'Current Stock, Batch & Expiry'}
        </div>
        {/* Mobile stock list */}
        <div className="md:hidden divide-y divide-slate-100">
          {data.products.map((p) => {
            const isLow = p.currentStock <= p.lowStockThreshold;
            return (
              <div key={p.id} className="p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">{p.nameBn}</div>
                  <div className="text-[11px] font-mono text-slate-400">
                    {p.sku} · {p.batchNo}{p.expiryDate ? ` · ${p.expiryDate}` : ''}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className={`text-xs font-bold tabular-nums inline-flex items-center gap-1 ${isLow ? 'text-red-700' : 'text-slate-900'}`}>
                    {isLow && <AlertTriangle className="w-3 h-3" />}
                    {formatNumber(p.currentStock, lang)} {p.unit}
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {formatBDT(Math.max(0, p.currentStock) * p.purchasePrice, lang)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'পণ্য' : 'Product'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'ব্যাচ / মেয়াদ' : 'Batch / Expiry'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'প্রারম্ভিক' : 'Opening'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'বর্তমান স্টক' : 'Current Stock'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'স্টক মূল্য' : 'Cost Value'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.products.map((p) => {
                const isLow = p.currentStock <= p.lowStockThreshold;
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4">
                      <div className="font-semibold text-slate-900">{p.nameBn}</div>
                      <div className="text-[11px] font-mono text-slate-400">{p.sku}</div>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                      {p.batchNo} · {p.expiryDate || '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-500">
                      {formatNumber(p.openingStock, lang)}
                    </td>
                    <td className={`py-2.5 px-4 text-right tabular-nums font-bold ${isLow ? 'text-red-700' : 'text-slate-900'}`}>
                      <span className="inline-flex items-center gap-1">
                        {isLow && <AlertTriangle className="w-3.5 h-3.5" />}
                        {formatNumber(p.currentStock, lang)} {p.unit}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums font-medium text-slate-700">
                      {formatBDT(Math.max(0, p.currentStock) * p.purchasePrice, lang)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Movement History */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 text-sm font-bold text-slate-900">
          {lang === 'bn' ? 'স্টক মুভমেন্ট ইতিহাস (Audit Trail)' : 'Stock Movement History'}
        </div>
        {/* Mobile movement history list */}
        <div className="md:hidden divide-y divide-slate-100">
          {data.stockMovements.slice(0, 30).map((m) => (
            <div key={m.id} className="p-3.5 space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-900 truncate">{m.productName}</span>
                <span className={`font-bold tabular-nums shrink-0 ${m.quantityDelta >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                  {m.quantityDelta >= 0 ? `+${formatNumber(m.quantityDelta, lang)}` : formatNumber(m.quantityDelta, lang)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="truncate">{formatDateDisplay(m.date, lang)} · {m.type} · {m.reason}</span>
                <span className="tabular-nums shrink-0">{lang === 'bn' ? 'স্টক:' : 'After:'} {formatNumber(m.stockAfter, lang)}</span>
              </div>
            </div>
          ))}
          {data.stockMovements.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-500">
              {lang === 'bn' ? 'কোনো স্টক মুভমেন্ট নেই' : 'No stock movements recorded'}
            </div>
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'পণ্য' : 'Product'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'ধরন' : 'Type'}</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'bn' ? 'কারণ ও রেফারেন্স' : 'Reason / Ref'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'পরিবর্তন' : 'Delta'}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{lang === 'bn' ? 'পরবর্তী স্টক' : 'Stock After'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.stockMovements.slice(0, 30).map((m) => (
                <tr key={m.id}>
                  <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">{formatDateDisplay(m.date, lang)}</td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{m.productName}</td>
                  <td className="py-2.5 px-4 text-slate-600">{m.type}</td>
                  <td className="py-2.5 px-4 text-slate-600">
                    {m.reason} <span className="font-mono text-[11px] text-slate-400">({m.referenceId})</span>
                  </td>
                  <td className={`py-2.5 px-4 text-right tabular-nums font-semibold ${m.quantityDelta >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                    {m.quantityDelta >= 0 ? `+${formatNumber(m.quantityDelta, lang)}` : formatNumber(m.quantityDelta, lang)}
                  </td>
                  <td className="py-2.5 px-4 text-right tabular-nums text-slate-700">{formatNumber(m.stockAfter, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-hidden">
          <form onSubmit={handleAdjust} className="bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-bold text-slate-900">
                {lang === 'bn' ? 'স্টক সমন্বয়' : 'Adjust Stock'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 space-y-3 text-sm overflow-y-auto flex-1">
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'পণ্য' : 'Product'}</span>
                <select value={productId} onChange={(e) => setProductId(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                  {data.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nameBn} (স্টক: {p.currentStock})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'ধরন' : 'Type'}</span>
                <select value={type} onChange={(e) => setType(e.target.value as StockMovementType)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                  <option value="damage">{lang === 'bn' ? 'নষ্ট / ড্যামেজ (-)' : 'Damage (-)'}</option>
                  <option value="adjustment">{lang === 'bn' ? 'স্টক সমন্বয় (+/-)' : 'Adjustment (+/-)'}</option>
                  <option value="transfer">{lang === 'bn' ? 'স্টক ট্রান্সফার' : 'Stock Transfer'}</option>
                  <option value="opening">{lang === 'bn' ? 'প্রারম্ভিক স্টক (+)' : 'Opening Stock (+)'}</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'পরিমাণ (ড্যামেজের জন্য ধনাত্মক সংখ্যা)' : 'Quantity Delta'}</span>
                <input required type="number" value={qty} onChange={(e) => setQty(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">{lang === 'bn' ? 'কারণ *' : 'Reason *'}</span>
                <input required value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" placeholder={lang === 'bn' ? 'যেমন: মেয়াদ উত্তীর্ণ / পরিবহনে ক্ষতি' : 'e.g. Expired / Damaged in transit'} />
              </label>
            </div>
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-2 shrink-0 pb-safe">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2.5 sm:py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg cursor-pointer">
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
