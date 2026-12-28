import React from 'react';
import { Printer, X, Download } from 'lucide-react';
import { useDBM } from '../lib/dbmStore';
import { formatBDT, formatDateDisplay, formatNumber, t } from '../lib/i18n';
import { exportTableToPDF } from '../lib/exportUtils';
import brandEmblem from '../assets/images/dbm_official_logo.png';
import type { Sale } from '../types/dbm';

interface InvoiceModalProps {
  sale: Sale;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ sale, onClose }) => {
  const { data, lang } = useDBM();
  const s = data.settings;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    exportTableToPDF(
      `${s.businessName} - Invoice ${sale.invoiceNo}`,
      `Customer: ${sale.customerName} (${sale.customerMobile}) | Date: ${sale.date} | Staff: ${sale.staffName}`,
      ['SKU', 'Item', 'Qty', 'Free', 'Unit Price (BDT)', 'Discount', 'Line Total (BDT)'],
      [
        ...sale.items.map((it) => [
          it.sku,
          it.productName,
          it.qty,
          it.freeQty,
          it.unitPrice.toFixed(2),
          it.discount.toFixed(2),
          it.lineTotal.toFixed(2),
        ]),
        ['', '', '', '', '', 'Subtotal', sale.subtotal.toFixed(2)],
        ['', '', '', '', '', 'Discount', sale.discount.toFixed(2)],
        ['', '', '', '', '', 'Net Total', sale.netTotal.toFixed(2)],
        ['', '', '', '', '', 'Paid', sale.paidAmount.toFixed(2)],
        ['', '', '', '', '', 'Due', sale.dueAmount.toFixed(2)],
      ],
      `Invoice_${sale.invoiceNo}`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 overflow-hidden">
      <div className="bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[94vh] flex flex-col overflow-hidden print-surface">
        {/* Toolbar */}
        <div className="no-print px-3.5 sm:px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
            {lang === 'bn' ? 'চালান / ইনভয়েস' : 'Invoice Preview'} · {sale.invoiceNo}
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={handleDownloadPDF}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              PDF
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              {t('printPdf', lang)}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-500 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 text-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5 mb-5">
            <div className="flex items-start gap-3">
              <img
                src={s.logoDataUrl || brandEmblem}
                alt={s.businessName || 'Distributor logo'}
                onError={(e) => {
                  if (e.currentTarget.src !== brandEmblem) e.currentTarget.src = brandEmblem;
                }}
                className="w-16 h-16 rounded-xl object-contain bg-white border border-slate-200 p-1 shrink-0"
              />
              <div>
                <h2 className="text-xl font-bold text-blue-800">
                  {lang === 'bn' ? s.businessNameBn : s.businessName}
                </h2>
                {s.address && <p className="text-xs text-slate-600 mt-1">{s.address}</p>}
                <p className="text-xs text-slate-600 tabular-nums">{[s.phone, s.email].filter(Boolean).join(' · ')}</p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                {lang === 'bn' ? 'বিক্রয় চালান' : 'SALES INVOICE'}
              </div>
              <div className="font-mono text-base font-bold text-slate-900 mt-0.5">
                {sale.invoiceNo}
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                {formatDateDisplay(sale.date, lang)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs mb-6 bg-slate-50 p-3.5 rounded-lg border border-slate-100">
            <div>
              <div className="text-slate-500">{lang === 'bn' ? 'দোকান / কাস্টমার' : 'Bill To'}</div>
              <div className="font-semibold text-slate-900 text-sm mt-0.5">{sale.customerName}</div>
              <div className="text-slate-600 mt-0.5">{sale.customerArea} · {sale.customerMobile}</div>
            </div>
            <div className="sm:text-right">
              <div className="text-slate-500">{lang === 'bn' ? 'বিক্রয়কারী ও পেমেন্ট' : 'Staff & Payment'}</div>
              <div className="font-semibold text-slate-900 mt-0.5">{sale.staffName}</div>
              <div className="text-slate-600 mt-0.5">
                {t(sale.paymentMethod, lang)} · {sale.saleType.toUpperCase()}
                {sale.trxId ? ` · TrxID: ${sale.trxId}` : ''}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto mb-6">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-y border-slate-300 text-slate-600 bg-slate-50">
                  <th className="py-2 px-2 text-left font-semibold">{lang === 'bn' ? 'পণ্য' : 'Product'}</th>
                  <th className="py-2 px-2 text-right font-semibold">{lang === 'bn' ? 'পরিমাণ' : 'Qty'}</th>
                  <th className="py-2 px-2 text-right font-semibold">{lang === 'bn' ? 'ফ্রি' : 'Free'}</th>
                  <th className="py-2 px-2 text-right font-semibold">{lang === 'bn' ? 'দর' : 'Price'}</th>
                  <th className="py-2 px-2 text-right font-semibold">{lang === 'bn' ? 'ছাড়' : 'Disc.'}</th>
                  <th className="py-2 px-2 text-right font-semibold">{lang === 'bn' ? 'মোট' : 'Total'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {sale.items.map((it) => (
                  <tr key={it.id}>
                    <td className="py-2.5 px-2">
                      <div className="font-medium text-slate-900">{it.productName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{it.sku}</div>
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums">{formatNumber(it.qty, lang)}</td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-emerald-700">{formatNumber(it.freeQty, lang)}</td>
                    <td className="py-2.5 px-2 text-right tabular-nums">{formatBDT(it.unitPrice, lang)}</td>
                    <td className="py-2.5 px-2 text-right tabular-nums">{formatBDT(it.discount, lang)}</td>
                    <td className="py-2.5 px-2 text-right tabular-nums font-semibold">{formatBDT(it.lineTotal, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row justify-between gap-6 border-t border-slate-200 pt-4">
            <div className="text-xs text-slate-500 max-w-xs">
              <div className="font-medium text-slate-700 mb-1">
                {lang === 'bn' ? 'পেমেন্ট তথ্য' : 'Payment Instructions'}
              </div>
              <div>bKash: {s.bkashNumber}</div>
              <div>Nagad: {s.nagadNumber}</div>
              <div className="mt-2 italic">{s.invoiceFooter}</div>
            </div>
            <div className="w-full sm:w-64 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">{lang === 'bn' ? 'সাব-টোটাল' : 'Subtotal'}</span>
                <span className="tabular-nums font-medium">{formatBDT(sale.subtotal, lang)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">{lang === 'bn' ? 'ছাড়' : 'Discount'}</span>
                <span className="tabular-nums font-medium">{formatBDT(sale.discount, lang)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold border-y border-slate-300 py-1.5 text-slate-900">
                <span>{lang === 'bn' ? 'সর্বমোট বিল' : 'Net Total'}</span>
                <span className="tabular-nums">{formatBDT(sale.netTotal, lang)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>{lang === 'bn' ? 'জমা' : 'Paid'}</span>
                <span className="tabular-nums">{formatBDT(sale.paidAmount, lang)}</span>
              </div>
              <div className="flex justify-between text-red-700 font-semibold">
                <span>{lang === 'bn' ? 'বাকি' : 'Due'}</span>
                <span className="tabular-nums">{formatBDT(sale.dueAmount, lang)}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 mt-12 pt-4 text-xs text-slate-500">
            <div className="border-t border-slate-300 pt-1.5 text-center">
              {lang === 'bn' ? 'গ্রাহকের স্বাক্ষর' : 'Customer Signature'}
            </div>
            <div className="border-t border-slate-300 pt-1.5 text-center">
              {lang === 'bn' ? 'অনুমোদিত স্বাক্ষর' : 'Authorized Signature'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
