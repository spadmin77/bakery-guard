import {displayDate} from '../../lib/business'
import {PageHeader} from '../../components/PageHeader'
import {businessDate} from '../../lib/business'
import React, { useState, useEffect, useMemo } from 'react';
import { vibrateConfirm, vibrateShort } from '../../lib/haptics';
import { storage } from '../../lib/storage';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../lib/permissions';
import { useLanguage } from '../../hooks/useLanguage';
import { useRealtime } from '../../hooks/useRealtime';
import { getProductName } from '../../lib/productUtils';
import type { LocalizedProduct } from '../../lib/productUtils';

export const ProductionTargets: React.FC = () => {

  const { language, t } = useLanguage();
  const manages = can(useAuth().user, 'targets.manage');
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
        <div className="grid target-layout grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1 space-y-6">
            <div className="glass rounded-3xl p-6 premium-shadow space-y-4 border-t-4 border-t-primary">
              <label htmlFor="productiontargets-selectedDate">{t('date')}</label>
              <input id="productiontargets-selectedDate"
                type="date"
                value={selectedDate}
                onChange={(e) => { vibrateShort(); setSelectedDate(e.target.value); }}
                className="w-full px-4 py-3.5 bg-white/70 dark:bg-slate-800/70 border-2 border-slate-200 dark:border-slate-700 rounded-2xl text-slate-900 dark:text-slate-100 font-bold focus:outline-none focus:border-primary transition-all cursor-pointer"
              />
              <div className="periods">
                <button type="button" aria-pressed={selectedDate === todayStr} onClick={() => { vibrateShort(); setSelectedDate(todayStr); }}>{t('today')}</button>
                <button type="button" aria-pressed={selectedDate === tomorrowStr} onClick={() => { vibrateShort(); setSelectedDate(tomorrowStr); }}>{t('tomorrow')}</button>
              </div>
            </div>

            {manages && <form onSubmit={handleSetTarget} className="glass rounded-3xl p-6 premium-shadow space-y-5 border-t-4 border-t-primary">
              <h2>{t('setTarget')}</h2>

              <div className="space-y-4">
                <div className="space-y-2 relative">
                  <label htmlFor="target-product" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('product')}</label>
                  <select id="target-product"
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                    required
                  >
                    <option value="">{t('selectProduct')}</option>
                    {productMenu.map(p => (
                      <option key={p.id} value={p.id}>{getProductName(p, language)}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label htmlFor="productiontargets-targetQty" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('target')}</label>
                  <input id="productiontargets-targetQty"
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
                className="action w-full"
              >
                {t('save')}
              </button>
            </form>}
          </div>

          <div className="md:col-span-2 space-y-6">
            <h2>{t('productionTargets')} <small className="hint">{displayDate(selectedDate)}</small></h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {targetsWithProgress.length === 0 ? (
                <div className="sm:col-span-2 panel target-empty">
                  <span className="material-symbols-outlined" aria-hidden>event_note</span>
                  <p>{t('noEntries')}</p>
                </div>
              ) : (
                targetsWithProgress.map((target: any) => {
                  const progress = Math.min(100, (target.actual / target.target_qty) * 100);
                  const isDone = progress >= 100;

                  return (
                    <div key={target.id} className="panel target-card">
                      <div className="target-line">
                        <h3>{target.product_type}</h3>
                        {manages && <button
                          type="button"
                          className="icon-button danger"
                          aria-label={t('delete') + ' ' + target.product_type}
                          onClick={async () => {
                            vibrateShort();
                            if (confirm('Delete target?')) {
                              await storage.delete('production_targets', target.id);
                            }
                          }}
                        >
                          <span className="material-symbols-outlined" aria-hidden>delete</span>
                        </button>}
                      </div>
                      <progress className={isDone ? 'done' : ''} max={100} value={progress} aria-label={target.product_type} />
                      <div className="target-line list-meta">
                        <span>{target.actual} / {target.target_qty} {t('units')}</span>
                        <span>{Math.round(progress)}%</span>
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
