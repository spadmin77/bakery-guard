import {displayDate} from '../../lib/business'
import React, { useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';

interface AuditData {
  sales: any[];
  production: any[];
  expenses: any[];
  waste: any[];
  productMenu: any[];
  period: 'day' | 'week' | 'month' | 'year';
  dateRange?: string;
  staffMap?: Record<string, string>;
  /** Only relevant when period === 'day' */
  isLocked?: boolean;
  lockTime?: string | null;
  lockedBy?: string | null;
  /** Owner-only delete callbacks — omit to hide delete controls */
  onDeleteSale?: (id: string) => Promise<void>;
  onDeleteProduction?: (id: string) => Promise<void>;
}

export const AuditReport: React.FC<AuditData> = ({
  sales,
  production,
  expenses,
  waste = [],
  productMenu,
  period,
  dateRange,
  staffMap = {},
  isLocked,
  lockTime,
  lockedBy,
  onDeleteSale,
  onDeleteProduction,
}) => {
  const { t } = useLanguage();
  const [showBreakdown, setShowBreakdown] = React.useState(false);
  const [breakdownMode, setBreakdownMode] = React.useState<'product' | 'records'>('product');
  const [showProduction, setShowProduction] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const totals = useMemo(() => {
    const totalSales = sales.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
    const totalQty   = sales.reduce((sum, s) => sum + (Number(s.qty)   || 0), 0);
    const totalProd  = production.reduce((sum, p) => sum + (Number(p.produced_qty) || 0), 0);
    const totalExp   = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    const menuPrices: Record<string, number> = {};
    productMenu.forEach(p => {
      menuPrices[p.name] = Number(p.base_unit_price || 0);
    });

    const totalWasteQty   = waste.reduce((sum, w) => sum + (Number(w.qty) || 0), 0);
    const totalWasteValue = waste.reduce((sum, w) => {
      const price = w.unit_price ?? menuPrices[w.product_type] ?? 0;
      return sum + (Number(w.qty) * price);
    }, 0);

    const grossProduction = totalProd;
    return {
      totalSales,
      totalQty,
      totalProd,
      grossProduction,
      totalExp,
      totalWasteQty,
      totalWasteValue,
      profit: totalSales - totalExp,
    };
  }, [sales, production, expenses, waste, productMenu]);

  const aggregatedSales = useMemo(() => {
    const map: Record<string, any> = {};
    sales.forEach(s => {
      const key = JSON.stringify([s.product_type,s.unit_price]);
      if (!map[key]) map[key] = { ...s, qty: 0, total: 0 };
      map[key].qty   += (Number(s.qty)   || 0);
      map[key].total += (Number(s.total) || 0);
      map[key].unit_price = s.unit_price;
    });
    return Object.values(map);
  }, [sales]);

  // Sorted individual sales records — newest first
  const sortedSales = useMemo(() =>
    [...sales].sort((a, b) =>
      new Date(b.created_at || b.date).getTime() - new Date(a.created_at || a.date).getTime()
    ), [sales]);

  // Sorted confirmed production batches — newest first
  const sortedProduction = useMemo(() =>
    [...production].sort((a, b) =>
      new Date(b.created_at || b.date).getTime() - new Date(a.created_at || a.date).getTime()
    ), [production]);

  const handleDelete = async (fn: (id: string) => Promise<void>, id: string) => {
    setDeletingId(id);
    try {
      await fn(id);
    } finally {
      setDeletingId(null);
    }
  };

  /** Lock status badge — only shown on the day view */
  const lockBadge = period === 'day' ? (
    isLocked ? (
      <div className="flex flex-col items-end gap-0.5">
        <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-500/10 border border-red-500/30 text-red-500 text-[10px] font-black uppercase tracking-widest">
          <span className="material-symbols-outlined text-[14px]">lock</span>
          {t('dayLockedFinal')}
        </span>
        {(lockTime || lockedBy) && (
          <p className="text-[9px] font-bold text-slate-400 pr-1">
            {lockTime && <span>{t('at') || 'at'} {lockTime}</span>}
            {lockedBy && <span className="ml-1">· {lockedBy}</span>}
          </p>
        )}
      </div>
    ) : (
      <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-500/10 border border-green-500/30 text-green-600 text-[10px] font-black uppercase tracking-widest">
        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse inline-block" />
        {t('shopOpen')}
      </span>
    )
  ) : null;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">

      <div className="setting-line"><h2 className="text-xl">{t('auditReport')} {dateRange}</h2>{isLocked&&lockBadge}</div>
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass p-6 rounded-3xl border-l-[6px] border-l-primary premium-shadow">
          <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1">{t('totalSales')}</p>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{t('etb')} {totals.totalSales.toLocaleString()}</p>
          <p className="text-[10px] font-bold text-slate-400 mt-1">{totals.totalQty} {t('units')}</p>
        </div>

        <div className="glass p-6 rounded-3xl border-l-[6px] border-l-blue-500 premium-shadow">
          <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1">{t('production')}</p>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{totals.grossProduction.toLocaleString()}</p>
          <p className="text-[10px] font-bold text-slate-400 mt-1">
            {t('confirmed')} · {t('netInStock')} <span className="text-slate-600 dark:text-slate-300 font-black">{production.reduce((sum,b)=>sum+Number(b.qty),0).toLocaleString()}</span>
          </p>
        </div>

        <div className="glass p-6 rounded-3xl border-l-[6px] border-l-red-500 premium-shadow">
          <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1">{t('expenses')}</p>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100 text-red-500">{t('etb')} {totals.totalExp.toLocaleString()}</p>
        </div>

        <div className="glass p-6 rounded-3xl border-l-[6px] border-l-green-500 premium-shadow">
          <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1">{t('netProfit')}</p>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100 text-green-500">{t('etb')} {totals.profit.toLocaleString()}</p>
        </div>
      </div>

      {/* Waste Card */}
      <div className="glass p-6 rounded-3xl premium-shadow overflow-hidden border-t-4 border-t-rose-500/30">
        <div className="flex justify-between items-center mb-6">
          <h4 className="text-xs font-black uppercase tracking-widest text-slate-500">{t('waste')}</h4>
          <div className="text-right">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">{t('totalValue')}</span>
            <span className="text-sm font-black text-rose-500">{t('etb')} {totals.totalWasteValue.toLocaleString()}</span>
          </div>
        </div>
        <div className="space-y-4">
          {waste.length === 0 ? (
            <p className="text-center py-8 text-sm font-bold text-slate-400 italic bg-slate-50 dark:bg-slate-800/30 rounded-2xl">
              {t('noWasteRecorded')}
            </p>
          ) : (
            waste.map((w, i) => {
              const price = w.unit_price ?? productMenu.find(p => p.name === w.product_type)?.base_unit_price ?? 0;
              return (
                <div key={i} className="flex justify-between items-center p-4 bg-rose-50/50 dark:bg-rose-500/5 rounded-2xl border border-rose-100/50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-500">
                      <span className="material-symbols-outlined">delete_outline</span>
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-900 dark:text-slate-100">{w.product_type}</p>
                      <p className="text-[10px] font-bold text-slate-400">
                        {w.qty} {t('units')} • {w.reason} <br/>
                        <span className="opacity-70">{t('recordedBy')} {staffMap[w.recorded_by] || w.recorded_by || 'Unknown'}</span>
                      </p>
                    </div>
                  </div>
                  <p className="font-black text-rose-600">{t('etb')} {(w.qty * price).toLocaleString()}</p>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ── Production Batches (Owner-only delete section) ── */}
      {onDeleteProduction && (
        <div className="glass p-6 rounded-3xl premium-shadow overflow-hidden border-t-4 border-t-blue-500/30">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h4 className="text-xs font-black uppercase tracking-widest text-slate-500">{t('productionBatches')}</h4>
              <p className="text-[10px] font-bold text-slate-400 mt-0.5">{sortedProduction.length} {sortedProduction.length === 1 ? t('confirmedBatchesSingle') : t('confirmedBatchesPlural')}</p>
            </div>
            <button
              onClick={() => setShowProduction(!showProduction)}
              className="text-[10px] font-black uppercase tracking-widest text-blue-500 hover:opacity-80 transition-opacity flex items-center gap-1"
            >
              {showProduction ? t('hide') : t('manage')}
              <span className="material-symbols-outlined text-[14px]">{showProduction ? 'expand_less' : 'expand_more'}</span>
            </button>
          </div>

          {showProduction && (
            <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
              {sortedProduction.length === 0 ? (
                <p className="text-center py-8 text-sm font-bold text-slate-400 italic bg-slate-50 dark:bg-slate-800/30 rounded-2xl">
                  {t('noConfirmedProductionBatches')}
                </p>
              ) : (
                sortedProduction.map(batch => (
                  <div key={batch.id} className="flex items-center justify-between p-4 bg-blue-50/50 dark:bg-blue-500/5 rounded-2xl border border-blue-100/50 dark:border-blue-900/20 gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 flex-shrink-0 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                        <span className="material-symbols-outlined">bakery_dining</span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-black text-slate-900 dark:text-slate-100 truncate">{batch.product_type}</p>
                        <p className="text-[10px] font-bold text-slate-400">
                          {batch.produced_qty} {t('units')}
                          {batch.submitted_by && <span className="ml-1">· {staffMap[batch.submitted_by] || 'Staff'}</span>}
                          {batch.date && <span className="ml-1">· {displayDate(batch.date)}</span>}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDelete(onDeleteProduction, batch.id)}
                      disabled={deletingId === batch.id}
                      title={t('deleteThisBatch')}
                      className="flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-xl bg-red-50 dark:bg-red-500/10 text-red-500 hover:bg-red-100 dark:hover:bg-red-500/20 active:scale-95 transition-all disabled:opacity-40"
                    >
                      {deletingId === batch.id
                        ? <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                        : <span className="material-symbols-outlined text-[18px]">delete</span>
                      }
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Sales Breakdown ── */}
      <div className="glass p-6 rounded-3xl premium-shadow overflow-hidden">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
          <div>
            <h4 className="text-xs font-black uppercase tracking-widest text-slate-500">{t('breakdown')}</h4>
            {onDeleteSale && (
              <p className="text-[10px] font-bold text-slate-400 mt-0.5">{sortedSales.length} {sortedSales.length === 1 ? t('transactionSingle') : t('transactionPlural')}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {/* Mode toggle — only shown when delete capability is active */}
            {onDeleteSale && (
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  onClick={() => setBreakdownMode('product')}
                  className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                    breakdownMode === 'product'
                      ? 'bg-white dark:bg-slate-700 text-primary shadow-sm'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  {t('byProduct')}
                </button>
                <button
                  onClick={() => { setBreakdownMode('records'); setShowBreakdown(true); }}
                  className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1 ${
                    breakdownMode === 'records'
                      ? 'bg-white dark:bg-slate-700 text-red-500 shadow-sm'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <span className="material-symbols-outlined text-[12px]">manage_history</span>
                  {t('records')}
                </button>
              </div>
            )}
            {/* Expand toggle — only shown in product mode */}
            {breakdownMode === 'product' && (
              <button
                onClick={() => setShowBreakdown(!showBreakdown)}
                className="text-[10px] font-black uppercase tracking-widest text-primary hover:opacity-80 transition-opacity flex items-center gap-1"
              >
                {showBreakdown ? t('hide') : t('showFullBreakdown')}
                <span className="material-symbols-outlined text-[14px]">
                  {showBreakdown ? 'expand_less' : 'expand_more'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* ── By Product view (aggregated) ── */}
        {breakdownMode === 'product' && (
          <div className="space-y-4">
            {(showBreakdown ? aggregatedSales : aggregatedSales.slice(0, 3)).map((s, i) => (
              <div key={i} className="flex justify-between items-center p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined">shopping_basket</span>
                  </div>
                  <div>
                    <p className="text-sm font-black text-slate-900 dark:text-slate-100">{s.product_type}</p>
                    <p className="text-[10px] font-bold text-slate-400">
                      {s.qty} x {t('etb')} {Number(s.unit_price || 0).toLocaleString()}
                    </p>
                  </div>
                </div>
                <p className="font-black text-slate-900 dark:text-slate-100">{t('etb')} {Number(s.total || 0).toLocaleString()}</p>
              </div>
            ))}

            {!showBreakdown && aggregatedSales.length > 3 && (
              <button
                onClick={() => setShowBreakdown(true)}
                className="w-full py-4 text-center text-[10px] font-bold text-slate-400 hover:text-primary transition-colors italic border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-2xl"
              >
                + {aggregatedSales.length - 3} {t('items')} ({t('clickToExpand')})
              </button>
            )}
          </div>
        )}

        {/* ── Individual Records view (with delete) ── */}
        {breakdownMode === 'records' && onDeleteSale && (
          <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
            {sortedSales.length === 0 ? (
              <p className="text-center py-8 text-sm font-bold text-slate-400 italic bg-slate-50 dark:bg-slate-800/30 rounded-2xl">
                {t('noSalesRecordsPeriod')}
              </p>
            ) : (
              <>
                <p className="text-[10px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-800/30 rounded-xl px-4 py-2 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">warning</span>
                  {t('deletionWarning')}
                </p>
                {sortedSales.map(sale => (
                  <div key={sale.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 flex-shrink-0 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                        <span className="material-symbols-outlined">shopping_basket</span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-black text-slate-900 dark:text-slate-100 truncate">{sale.product_type}</p>
                        <p className="text-[10px] font-bold text-slate-400">
                          {sale.qty} x {t('etb')} {Number(sale.unit_price || 0).toLocaleString()}
                          {sale.sold_by && <span className="ml-1">· {staffMap[sale.sold_by] || 'Staff'}</span>}
                          {sale.date && <span className="ml-1">· {displayDate(sale.date)}</span>}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <p className="font-black text-slate-900 dark:text-slate-100 text-sm">{t('etb')} {Number(sale.total || 0).toLocaleString()}</p>
                      <button
                        onClick={() => handleDelete(onDeleteSale, sale.id)}
                        disabled={!!sale.order_id || deletingId === sale.id}
                        title={t('deleteThisSale')}
                        className="w-9 h-9 flex items-center justify-center rounded-xl bg-red-50 dark:bg-red-500/10 text-red-500 hover:bg-red-100 dark:hover:bg-red-500/20 active:scale-95 transition-all disabled:opacity-40"
                      >
                        {deletingId === sale.id
                          ? <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                          : <span className="material-symbols-outlined text-[18px]">delete</span>
                        }
                      </button>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
