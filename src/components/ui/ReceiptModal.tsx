import {BusinessLogo} from "../BusinessLogo";
import {displayDate} from '../../lib/business'
import React from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { vibrateShort } from '../../lib/haptics';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: {
    id: string;
    date: string;
    product_type?: string;
    category?: string;
    qty?: number;
    unit_price?: number;
    total: number;
    seller?: string;
    type: 'sale' | 'expense';
  } | null;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ isOpen, onClose, data }) => {
  const { t } = useLanguage();

  if (!isOpen || !data) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[2.5rem] overflow-hidden shadow-2xl premium-shadow border border-white/20 text-center">

        {/* Receipt Header */}
        <div className="bg-primary p-8 text-white relative">
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <BusinessLogo className="receipt-logo"/>
          </div>
          <h2 className="text-2xl font-black tracking-tight">{t('bakeryGuard')}</h2>
          <p>{import.meta.env.VITE_RECEIPT_CONTACT}</p>
          <p className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-80 mt-1">{t('receipt')}</p>

          {/* Decorative Circles */}
          <div className="absolute -bottom-3 left-0 right-0 flex justify-between px-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="w-6 h-6 rounded-full bg-white dark:bg-slate-900"></div>
            ))}
          </div>
        </div>

        {/* Receipt Body */}
        <div className="p-8 pt-10 space-y-6">
          <div className="flex justify-between items-start text-left">
            <div>
              <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">{t('date')}</p>
              <p className="font-bold text-slate-900 dark:text-slate-100">{displayDate(data.date)}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">{t('orderNumber')}</p>
              <p className="font-mono font-bold text-slate-900 dark:text-slate-100">#{data.id.slice(0, 8).toUpperCase()}</p>
            </div>
          </div>

          <div className="py-6 border-y-2 border-dashed border-slate-100 dark:border-slate-800 space-y-4">
            <div className="flex justify-between items-center text-lg font-black">
              <span className="text-slate-900 dark:text-slate-100">{data.product_type || data.category}</span>
              <span className="text-primary">{t('etb')} {(data.total || 0).toLocaleString()}</span>
            </div>
            {data.qty && (
              <div className="flex justify-between text-sm font-bold text-slate-500">
                <span>{data.qty} {t('units')} × {t('etb')} {data.unit_price}</span>
                <span>{t('total')}</span>
              </div>
            )}
          </div>

          <div className="text-center space-y-1">
             <p className="text-[10px] uppercase font-black text-slate-400 tracking-[0.3em] mb-4">{t('thankYou')}</p>
             <div className="w-full h-12 bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center justify-center overflow-hidden opacity-50">
               <div className="flex gap-1">
                 {[...Array(40)].map((_, i) => (
                   <div key={i} className={`w-1 h-8 bg-slate-400 ${i % 3 === 0 ? 'h-10' : 'h-6'} rounded-full`}></div>
                 ))}
               </div>
             </div>
          </div>

          <button
            onClick={() => { vibrateShort(); onClose(); }}
            className="w-full py-5 bg-primary text-white rounded-[1.5rem] font-black text-lg shadow-xl shadow-primary/20 hover:shadow-2xl active:scale-95 transition-all mt-4"
          >
            {t('received')}
          </button>
        </div>
      </div>
    </div>
  );
};
