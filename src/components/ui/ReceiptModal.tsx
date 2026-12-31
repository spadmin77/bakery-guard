import {BusinessLogo} from "../BusinessLogo";
import {displayDate} from '../../lib/business'
import { receiptNumber } from '../../lib/report';
import { useLanguage } from '../../hooks/useLanguage';
import { vibrateShort } from '../../lib/haptics';

export type Receipt = {
  id: string;
  date: string;
  total: number;
  items: { id: string; product_type: string; qty: number; unit_price: number; total: number }[];
};

export const ReceiptModal = ({ data, onClose }: { data: Receipt; onClose: () => void }) => {
  const { t } = useLanguage();
  const money = (value: number) => t('etb') + ' ' + value.toLocaleString();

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
              <p className="font-mono font-bold text-slate-900 dark:text-slate-100">#{receiptNumber(data)}</p>
            </div>
          </div>

          <div className="receipt-items">
            <ul>
              {data.items.map((item) => (
                <li key={item.id}>
                  <span>{item.product_type}<small>{item.qty} × {money(item.unit_price)}</small></span>
                  <b>{money(item.total)}</b>
                </li>
              ))}
            </ul>
            <p><span>{t('total')}</span><strong>{money(data.total)}</strong></p>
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
