import {displayDate} from '../../lib/business'
import {PageHeader} from '../../components/PageHeader'
import {businessDate} from '../../lib/business'
import React, { useState, useEffect, useMemo } from 'react';
import { vibrateConfirm, vibrateShort } from '../../lib/haptics';
import { storage } from '../../lib/storage';
import { useLanguage } from '../../hooks/useLanguage';
import { useRealtime } from '../../hooks/useRealtime';
import { getProductName } from '../../lib/productUtils';
import type { LocalizedProduct } from '../../lib/productUtils';

export const ProductionTargets: React.FC = () => {

  const { language, t } = useLanguage();
  const [productMenu, setProductMenu] = useState<LocalizedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const todayStr = businessDate();
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowStr = businessDate(tomorrowDate);

  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Realtime hooks
  const realtimeMenu = useRealtime<any[]>('product_menu');
  const realtimeTargets = useRealtime<any[]>('production_targets');
  const realtimeConfirmed = useRealtime<any[]>('confirmed_production');

  useEffect(() => {
    if (realtimeMenu !== undefined && realtimeTargets !== undefined) {
      setProductMenu((realtimeMenu || []).map((p: any) => ({
        id: p.id,
        name: p.name,
        name_am: p.name_am ?? null,
        name_om: p.name_om ?? null,
        base_unit_price: p.base_unit_price ?? 0,
        status: p.status || 'Confirmed'
      })));
      setLoading(false);
    }
  }, [realtimeMenu, realtimeTargets]);

  const targetsWithProgress = useMemo(() => {
    const targets = (realtimeTargets || []).filter((t: any) => t.date === selectedDate);
    const confirmed = (realtimeConfirmed || []).filter((c: any) => c.date === selectedDate);

    return targets.map((t: any) => {
      const actual = confirmed
        .filter((c: any) => c.product_type === t.product_type)
        .reduce((sum, c) => sum + (c.produced_qty || 0), 0);
      return { ...t, actual };
    });
  }, [realtimeTargets, realtimeConfirmed, selectedDate]);

  const [selectedProductId, setSelectedProductId] = useState('');
  const [targetQty, setTargetQty] = useState('');

  const handleSetTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    const menuItem = productMenu.find(p => p.id === selectedProductId);
    if (!menuItem || !targetQty) return;

    try {
      vibrateConfirm();
      const existing = targetsWithProgress.find((t: any) => t.product_type === menuItem.name);

      if (existing) {
        await storage.update('production_targets', existing.id, {
          target_qty: parseInt(targetQty)
        });
      } else {
        const newTarget = {
          id: crypto.randomUUID(),
          date: selectedDate,
          product_type: menuItem.name,
          target_qty: parseInt(targetQty)
        };
        await storage.add('production_targets', newTarget);
      }

      setSelectedProductId('');
      setTargetQty('');
    } catch (e: any) {
      console.error('Target set failed:', e);
      alert(e.message || t('syncError'));
    }
  };

  if (loading) return null;

  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen pb-24 font-manrope">
      <PageHeader title={t('productionTargets')}></PageHeader>

      <main className="w-full max-w-7xl mx-auto px-4 md:px-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1 space-y-6">
            <div className="glass rounded-3xl p-6 premium-shadow space-y-4 border-t-4 border-t-primary">
              <div className="flex items-center gap-3 mb-2">
                <span className="material-symbols-outlined text-primary">calendar_month</span>
                <label className="text-sm font-extrabold text-slate-900 dark:text-slate-100">{t('date') || 'Select Date'}</label>
              </div>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => { vibrateShort(); setSelectedDate(e.target.value); }}
                className="w-full px-4 py-3.5 bg-white/70 dark:bg-slate-800/70 border-2 border-slate-200 dark:border-slate-700 rounded-2xl text-slate-900 dark:text-slate-100 font-bold focus:outline-none focus:border-primary transition-all cursor-pointer"
              />
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { vibrateShort(); setSelectedDate(todayStr); }}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all border-2 ${
                    selectedDate === todayStr
                      ? 'bg-primary text-white border-primary shadow-md shadow-primary/20 scale-105'
                      : 'bg-transparent border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary hover:text-primary'
                  }`}
                >
                  {t('today') || 'Today'}
                </button>
                <button
                  type="button"
                  onClick={() => { vibrateShort(); setSelectedDate(tomorrowStr); }}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all border-2 ${
                    selectedDate === tomorrowStr
                      ? 'bg-primary text-white border-primary shadow-md shadow-primary/20 scale-105'
                      : 'bg-transparent border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary hover:text-primary'
                  }`}
                >
                  {t('tomorrow') || 'Tomorrow'}
                </button>
              </div>
            </div>

            <form onSubmit={handleSetTarget} className="glass rounded-3xl p-6 premium-shadow space-y-5 border-t-4 border-t-primary">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">{t('setTarget')}</h2>

              <div className="space-y-4">
                <div className="space-y-2 relative">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('product')}</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors appearance-none"
                    required
                  >
                    <option value="">{t('selectProduct')}</option>
                    {productMenu.map(p => (
                      <option key={p.id} value={p.id}>{getProductName(p, language)}</option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined absolute right-4 top-10 text-slate-400 pointer-events-none">arrow_drop_down</span>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('target')}</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={targetQty}
                    onChange={(e) => setTargetQty(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-primary text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/20 hover:opacity-90 active:scale-95 transition-all focus:outline-none"
              >
                {t('save')}
              </button>
            </form>
          </div>

          <div className="md:col-span-2 space-y-6">
            <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">list_alt</span>
              {t('productionTargets')} - {displayDate(selectedDate)}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {targetsWithProgress.length === 0 ? (
                <div className="sm:col-span-2 glass rounded-3xl p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 opacity-50">
                  <span className="material-symbols-outlined text-4xl mb-2 text-slate-300">find_in_page</span>
                  <p className="font-bold text-slate-400">No targets set for this date.</p>
                </div>
              ) : (
                targetsWithProgress.map((target: any) => {
                  const progress = Math.min(100, (target.actual / target.target_qty) * 100);
                  const isDone = progress >= 100;

                  return (
                    <div key={target.id} className="glass p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 premium-shadow group hover:border-primary/30 transition-all">
                      <div className="flex justify-between items-start mb-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isDone ? 'bg-green-100 text-green-600' : 'bg-primary/10 text-primary'}`}>
                          <span className="material-symbols-outlined">{isDone ? 'check_circle' : 'inventory_2'}</span>
                        </div>
                        <button
                           onClick={async () => {
                             vibrateShort();
                             if(confirm('Delete target?')) {
                               await storage.delete('production_targets', target.id);
                             }
                           }}
                           className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                        >
                          <span className="material-symbols-outlined text-sm">delete</span>
                        </button>
                      </div>

                      <div>
                        <h4 className="font-extrabold text-slate-900 dark:text-slate-100">{target.product_type}</h4>

                        <div className="mt-4 space-y-2">
                          <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
                            <span className="text-slate-400">{t('progress')}</span>
                            <span className={isDone ? 'text-green-500' : 'text-primary'}>{Math.round(progress)}%</span>
                          </div>
                          <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-1000 ease-out rounded-full ${isDone ? 'bg-green-500' : 'bg-primary'}`}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <div className="flex justify-between items-end mt-1">
                            <p className="text-2xl font-black text-slate-900 dark:text-white">
                              {target.actual}<span className="text-slate-400 text-sm font-bold ml-1">/ {target.target_qty}</span>
                            </p>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('units')}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
