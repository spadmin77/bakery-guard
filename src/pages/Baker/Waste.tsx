import {displayDate} from '../../lib/business'
import {PageHeader} from '../../components/PageHeader'
import {businessDate} from '../../lib/business'
import React, { useState, useEffect } from 'react';
import { vibrateConfirm } from '../../lib/haptics';
import { storage } from '../../lib/storage';
import { useLanguage } from '../../hooks/useLanguage';
import { useRealtime } from '../../hooks/useRealtime';
import { getProductName } from '../../lib/productUtils';
import type { LocalizedProduct } from '../../lib/productUtils';

export const Waste: React.FC = () => {

  const { language, t } = useLanguage();
  const [productMenu, setProductMenu] = useState<LocalizedProduct[]>([]);
  const [wasteRecords, setWasteRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Realtime hooks
  const realtimeMenu = useRealtime<any[]>('product_menu');
  const realtimeWaste = useRealtime<any[]>('waste_records');
  const realtimeProduction = useRealtime<any[]>('confirmed_production');

  useEffect(() => {
    if (realtimeMenu !== undefined && realtimeWaste !== undefined && realtimeProduction !== undefined) {
      setProductMenu((realtimeMenu || []).map((p: any) => ({
        id: p.id,
        name: p.name,
        name_am: p.name_am ?? null,
        name_om: p.name_om ?? null,
        base_unit_price: p.base_unit_price ?? 0,
        status: p.status || 'Confirmed'
      })));
      setWasteRecords(realtimeWaste || []);
      setLoading(false);
    }
  }, [realtimeMenu, realtimeWaste, realtimeProduction]);

  const [selectedProductId, setSelectedProductId] = useState('');
  const [wasteQty, setWasteQty] = useState('');
  const [adding, setAdding] = useState(false);
  const [category, setCategory] = useState('');
  const [reason, setReason] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const availableProducts = productMenu.filter(menuItem => {
    const activeBatches = (realtimeProduction || []).filter(p =>
      p.product_type === menuItem.name && p.status === 'Confirmed' && p.qty > 0
    );
    const hasStock = activeBatches.reduce((sum, p) => sum + (p.qty || 0), 0) > 0;
    const matchesSearch = getProductName(menuItem, language).toLowerCase().includes(searchQuery.toLowerCase());
    return hasStock && matchesSearch;
  });

  const handleRecordWaste = async (e: React.FormEvent) => {
    e.preventDefault();
    const menuItem = productMenu.find(p => p.id === selectedProductId);
    if (!menuItem || !wasteQty || !category) return;

    try {
      vibrateConfirm();

      // Validation: Ensure product exists in menu and has stock
      const activeBatches = (realtimeProduction || []).filter(p =>
        p.product_type === menuItem.name && p.status === 'Confirmed' && p.qty > 0
      );

      const availableStock = activeBatches.reduce((sum, p) => sum + (p.qty || 0), 0);
      const requestedQty = parseInt(wasteQty);

      if (availableStock <= 0 || requestedQty <= 0) {
        alert(`${t('error') || 'Error'}: No available stock for ${getProductName(menuItem, language)}.`);
        return;
      }

      if (requestedQty > availableStock) {
        alert(`${t('error') || 'Error'}: Waste quantity (${requestedQty}) exceeds available stock (${availableStock}).`);
        return;
      }

      await storage.stock({product:menuItem.name,units:requestedQty,expected_price:null,category_name:category,note:reason,business_day:businessDate()})
      setSelectedProductId('');
      setWasteQty('');
      setCategory('');
      setReason('');
      setSearchQuery('');
      setAdding(false);
      alert(t('saveSuccessful') || 'Recorded successfully');
    } catch (e: any) {
      console.error('Waste recording failed:', e);
      alert(e.message || t('syncError'));
    }
  };

  if (loading) return null;

  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen pb-24 font-manrope">
      <PageHeader title={t('waste')}>
        <button type="button" className="action" aria-expanded={adding} aria-controls="waste-entry" onClick={() => setAdding(!adding)}>
          <span className="material-symbols-outlined" aria-hidden>{adding ? 'close' : 'add'}</span>
          {adding ? t('cancel') : t('addWaste')}
        </button>
      </PageHeader>

      <main className="w-full max-w-7xl mx-auto px-4 md:px-8 space-y-8">
        <form id="waste-entry" hidden={!adding} onSubmit={handleRecordWaste} className="glass rounded-3xl p-6 md:p-8 premium-shadow border-t-4 border-t-red-500 space-y-5">
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mb-6">{t('recordWaste')}</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="space-y-2 relative col-span-1 md:col-span-2 lg:col-span-1">
              <label htmlFor="waste-searchQuery" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('product')}</label>
              <div className="flex flex-col gap-2">
                <div className="relative group">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-red-500 transition-colors z-10 text-[18px]">search</span>
                  <input id="waste-searchQuery"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('searchProducts') || 'Search...'}
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 focus:border-red-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none transition-colors text-sm font-medium"
                  />
                </div>
                <div className="relative">
                  <select
                    aria-label={t("selectProduct")} value={selectedProductId}
                    onChange={(e) => {
                      setSelectedProductId(e.target.value);
                      if (e.target.value) setSearchQuery(''); // Clear search when item picked
                    }}
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-red-500 focus:outline-none transition-colors appearance-none shadow-sm"
                    required
                  >
                    <option value="">{t('selectProduct')}</option>
                    {availableProducts.map(p => (
                      <option key={p.id} value={p.id}>{getProductName(p, language)}</option>
                    ))}
                    {selectedProductId && !availableProducts.find(p => p.id === selectedProductId) && (
                      <option value={selectedProductId}>
                        {getProductName(productMenu.find(p => p.id === selectedProductId)!, language)}
                      </option>
                    )}
                  </select>
                  <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">arrow_drop_down</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="waste-wasteQty" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('qty')}</label>
              <input id="waste-wasteQty"
                type="number"
                placeholder="0"
                value={wasteQty}
                onChange={(e) => setWasteQty(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-red-500 focus:outline-none transition-colors"
                required
              />
            </div>

            <div className="space-y-2 relative">
              <label htmlFor="waste-category" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('wasteCategory')}</label>
              <select
                id="waste-category" value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-red-500 focus:outline-none transition-colors appearance-none"
                required
              >
                <option value="" disabled hidden>{t('selectCategory')}</option>
                <option value="Leftover">{t('leftover')}</option>
                <option value="Spoilage">{t('spoilage')}</option>
                <option value="Damaged">{t('damaged')}</option>
                <option value="Rejected">{t('rejected')}</option>
              </select>
              <span className="material-symbols-outlined absolute right-4 top-10 text-slate-400 pointer-events-none">arrow_drop_down</span>
            </div>

            <div className="space-y-2">
              <label htmlFor="waste-reason" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('reason')}</label>
              <input id="waste-reason"
                type="text"
                placeholder={t('reason')}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-red-500 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full md:w-auto px-8 py-4 rounded-xl font-bold bg-red-500 text-white shadow-lg shadow-red-500/20 hover:opacity-90 active:scale-95 transition-all focus:outline-none mt-4"
          >
            {t('recordWaste')}
          </button>
        </form>

        <div className="space-y-6">
          <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 mb-4">{t('history')}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...wasteRecords].sort((a,b) => new Date(b.created_at || b.date).getTime() - new Date(a.created_at || a.date).getTime()).slice(0, 10).map((record) => (
              <div key={record.id} className="glass p-5 rounded-3xl border border-slate-100 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-extrabold text-slate-900 dark:text-slate-100">{record.product_type}</p>
                    {record.category && (
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                        record.category === 'Leftover' ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400' :
                        record.category === 'Spoilage' ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400' :
                        record.category === 'Damaged' ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400' :
                        'bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-400'
                      }`}>
                        {t(record.category.toLowerCase() as any) || record.category}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-slate-500">{record.qty} {t('units')}</p>
                  {record.reason && <p className="text-[10px] italic text-slate-400 mt-1">{record.reason}</p>}
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold text-slate-400 capitalize">{displayDate(record.date)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};
