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
    qty?: number;
    unit_price?: number;
    total: number;
    seller?: string;
    type: 'sale';
  } | null;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ isOpen, onClose, data }) => {
  const { t } = useLanguage();

  if (!isOpen || !data) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[2.5rem] overflow-hidden shadow-2xl premium-shadow border border-white/20 text-center">

        {/* Receipt Header */}
        <div className="receipt-head">
          <div className="w-14 h-14 mx-auto mb-2">
            <BusinessLogo className="receipt-logo"/>
          </div>
          <h2 className="text-2xl font-black tracking-tight">{t('bakeryGuard')}</h2>
          <p>{import.meta.env.VITE_RECEIPT_CONTACT}</p>
          <p className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-80 mt-1">{t('receipt')}</p>

        </div>

        {/* Receipt Body */}
        <div className="p-6 space-y-6">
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
              <span className="text-slate-900 dark:text-slate-100">{data.product_type}</span>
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
          </div>

          <button
            onClick={() => { vibrateShort(); onClose(); }}
            className="action w-full"
          >
            {t('received')}
          </button>
        </div>
      </div>
    </div>
  );
};
