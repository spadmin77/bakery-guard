import {displayDate} from '../../lib/business'
import React, { useMemo } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { EmptyState, ListRow, Tag } from './List';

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
  /** Period picker shown beside the heading */
  controls?: React.ReactNode;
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
  controls,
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

  const money = (value: number) => `${t('etb')} ${value.toLocaleString()}`;
  const deleteButton = (fn: (id: string) => Promise<void>, id: string, label: string, disabled = false) => (
    <button
      type="button"
      className="icon-button danger"
      title={label}
      aria-label={label}
      disabled={disabled || deletingId === id}
      onClick={() => handleDelete(fn, id)}
    >
      <span className={'material-symbols-outlined' + (deletingId === id ? ' animate-spin' : '')} aria-hidden>
        {deletingId === id ? 'progress_activity' : 'delete'}
      </span>
    </button>
  );
  const unitsLeft = production.reduce((sum, b) => sum + Number(b.qty), 0).toLocaleString();
  const visibleSales = showBreakdown ? aggregatedSales : aggregatedSales.slice(0, 3);

  return (
    <div className="stack">
      <div className="section-head">
        <h2>{t('auditReport')} {dateRange}</h2>
        {period === 'day' && isLocked && (
          <span className="lock-note">
            <Tag tone="bad">{t('dayLockedFinal')}</Tag>
            {lockTime && <span>{t('at')} {lockTime}</span>}
            {lockedBy && <span>· {lockedBy}</span>}
          </span>
        )}
        {controls}
      </div>

      <div className="metrics">
        <section className="metric">
          <div>{t('totalSales')}</div>
          <strong>{totals.totalSales.toLocaleString()} <small>{t('etb')}</small></strong>
          <p>{totals.totalQty} {t('units')}</p>
        </section>
        <section className="metric">
          <div>{t('production')}</div>
          <strong>{totals.grossProduction.toLocaleString()} <small>{t('units')}</small></strong>
          <p>{t('netInStock')} {unitsLeft}</p>
        </section>
        <section className="metric">
          <div>{t('expenses')}</div>
          <strong>{totals.totalExp.toLocaleString()} <small>{t('etb')}</small></strong>
        </section>
        <section className="metric">
          <div>{t('netProfit')}</div>
          <strong className={totals.profit < 0 ? 'tone-bad' : 'tone-good'}>{totals.profit.toLocaleString()} <small>{t('etb')}</small></strong>
        </section>
      </div>

      {/* Sales */}
      <section className="panel">
        <div className="section-head">
          <h3>{t('breakdown')} <small>{sortedSales.length} {sortedSales.length === 1 ? t('transactionSingle') : t('transactionPlural')}</small></h3>
          {onDeleteSale && (
            <div className="periods">
              {(['product', 'records'] as const).map(mode => (
                <button
                  type="button"
                  key={mode}
                  aria-pressed={breakdownMode === mode}
                  onClick={() => { setBreakdownMode(mode); if (mode === 'records') setShowBreakdown(true); }}
                >
                  {mode === 'product' ? t('byProduct') : t('records')}
                </button>
              ))}
            </div>
          )}
        </div>
        {sales.length === 0 ? (
          <EmptyState icon="receipt_long">{t('noSalesRecordsPeriod')}</EmptyState>
        ) : breakdownMode === 'records' && onDeleteSale ? (
          <>
            <p className="notice">
              <span className="material-symbols-outlined" aria-hidden>warning</span>
              {t('deletionWarning')}
            </p>
            <div className="list">
              {sortedSales.map(sale => (
                <ListRow
                  key={sale.id}
                  title={sale.product_type}
                  meta={<>
                    {sale.qty} × {money(Number(sale.unit_price || 0))}
                    {sale.sold_by && <> · {staffMap[sale.sold_by] || t('staff')}</>}
                    {sale.date && <> · {displayDate(sale.date)}</>}
                  </>}
                  value={money(Number(sale.total || 0))}
                >
                  {deleteButton(onDeleteSale, sale.id, t('deleteThisSale'), !!sale.order_id)}
                </ListRow>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="list">
              {visibleSales.map((s, i) => (
                <ListRow
                  key={i}
                  title={s.product_type}
                  meta={<>{s.qty} × {money(Number(s.unit_price || 0))}</>}
                  value={money(Number(s.total || 0))}
                />
              ))}
            </div>
            {aggregatedSales.length > 3 && (
              <button type="button" className="text-button" aria-expanded={showBreakdown} onClick={() => setShowBreakdown(!showBreakdown)}>
                {showBreakdown ? t('hide') : `${t('showFullBreakdown')} (+${aggregatedSales.length - 3})`}
              </button>
            )}
          </>
        )}
      </section>

      {/* Waste */}
      <section className="panel">
        <div className="section-head">
          <h3>{t('waste')}</h3>
          {waste.length > 0 && <strong className="tone-bad">{money(totals.totalWasteValue)}</strong>}
        </div>
        {waste.length === 0 ? (
          <EmptyState icon="task_alt">{t('noWasteRecorded')}</EmptyState>
        ) : (
          <div className="list">
            {waste.map((w, i) => {
              const price = w.unit_price ?? productMenu.find(p => p.name === w.product_type)?.base_unit_price ?? 0;
              return (
                <ListRow
                  key={w.id ?? i}
                  title={w.product_type}
                  meta={<>
                    {w.qty} {t('units')}{w.reason && <> · {w.reason}</>} · {t('recordedBy')} {staffMap[w.recorded_by] || t('staff')}
                  </>}
                  value={money(w.qty * price)}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Confirmed batches, with owner-only removal */}
      {onDeleteProduction && (
        <section className="panel">
          <div className="section-head">
            <h3>{t('productionBatches')} <small>{sortedProduction.length} {sortedProduction.length === 1 ? t('confirmedBatchesSingle') : t('confirmedBatchesPlural')}</small></h3>
            <button type="button" className="text-button" aria-expanded={showProduction} onClick={() => setShowProduction(!showProduction)}>
              {showProduction ? t('hide') : t('manage')}
            </button>
          </div>
          {showProduction && (sortedProduction.length === 0 ? (
            <EmptyState icon="bakery_dining">{t('noConfirmedProductionBatches')}</EmptyState>
          ) : (
            <div className="list">
              {sortedProduction.map(batch => (
                <ListRow
                  key={batch.id}
                  title={batch.product_type}
                  meta={<>
                    {batch.submitted_by && (staffMap[batch.submitted_by] || t('staff'))}
                    {batch.date && <> · {displayDate(batch.date)}</>}
                  </>}
                  value={<>{batch.produced_qty} {t('units')}</>}
                >
                  {deleteButton(onDeleteProduction, batch.id, t('deleteThisBatch'))}
                </ListRow>
              ))}
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
