import { ExportReport } from '../../components/ExportReport';
import { periodStart } from '../../lib/report';
import { can } from '../../lib/permissions';
import { useAuth } from '../../context/AuthContext';
import {displayDate} from '../../lib/business'
import {PageHeader} from '../../components/PageHeader'
import { EmptyState, ListRow } from '../../components/ui/List';
import {businessDate} from '../../lib/business'
import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { vibrateShort } from '../../lib/haptics';
import { useRealtime } from '../../hooks/useRealtime';
import { storage } from '../../lib/storage';

export const Financials: React.FC = () => {

  const posts = can(useAuth().user, "petty.record");
  const { t } = useLanguage();
  const [sales, setSales] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [pettyCash, setPettyCash] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPettyModalOpen, setIsPettyModalOpen] = useState(false);
  const [pettyType, setPettyType] = useState<'In' | 'Out'>('In');
  const [pettyAmount, setPettyAmount] = useState('');
  const [pettyDesc, setPettyDesc] = useState('');
  const [saving, setSaving] = useState(false);

  // Realtime hooks
  const staff=useRealtime<any[]>('staff_members')
  const realtimeSales = useRealtime<any[]>('sales_records');
  const realtimeExpenses = useRealtime<any[]>('expenses_records');
  const realtimePettyCash = useRealtime<any[]>('petty_cash');

  useEffect(() => {
    if (realtimeSales !== undefined && realtimeExpenses !== undefined && realtimePettyCash !== undefined) {
      setSales(realtimeSales || []);
      setExpenses(realtimeExpenses || []);
      setPettyCash(realtimePettyCash || []);
      setLoading(false);
    }
  }, [realtimeSales, realtimeExpenses, realtimePettyCash]);

  const handleAddPetty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!posts || !pettyAmount || isNaN(Number(pettyAmount))) return;

    setSaving(true);
    try {
      await storage.add('petty_cash', {
        id: crypto.randomUUID(),
        date: businessDate(),
        amount: Number(pettyAmount),
        type: pettyType,
        description: pettyDesc,
        created_at: new Date().toISOString()
      });
      setIsPettyModalOpen(false);
      setPettyAmount('');
      setPettyDesc('');
      vibrateShort();
    } catch {
      alert(t('syncError'));
    } finally {
      setSaving(false);
    }
  };

  const totalRevenue = sales.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const totalPettyOut = pettyCash.filter(p => p.type === 'Out').reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const pettyBalance = pettyCash.reduce((sum, p) => p.type === 'In' ? sum + Number(p.amount) : sum - Number(p.amount), 0);
  const netProfit = totalRevenue - (totalExpenses + totalPettyOut);

  if (loading) return null;

  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen pb-24 font-manrope">

      <PageHeader title={t('financials')}><ExportReport from={businessDate(periodStart('month'))} /></PageHeader>

      <main className="w-full max-w-7xl mx-auto px-4 md:px-8 space-y-8">

        <div className="metrics">
 {[[t('netProfit'),netProfit,'account_balance_wallet'],[t('sales'),totalRevenue,'trending_up'],[t('expenses'),totalExpenses+totalPettyOut,'trending_down'],[t('pettyCash'),pettyBalance,'payments']].map(([label,amount,icon])=><section className="metric" key={icon}><div><span className="material-symbols-outlined" aria-hidden>{icon}</span>{label}</div><strong>{amount.toLocaleString()} <small>{t('etb')}</small></strong></section>)}
 </div>
 {/* Ledgers Grid */}
        <div className="review-grid even">
          <section>
            <div className="section-head"><h2>{t('sales')}</h2></div>
            {sales.length === 0 ? <EmptyState icon="point_of_sale">{t('noSales')}</EmptyState> : (
              <div className="list">
                {sales.slice(0, 10).map(sale => (
                  <ListRow
                    key={sale.id}
                    title={sale.product_type}
                    meta={<>{sale.qty} {t('units')} · {staff?.find(person=>person.id===sale.sold_by)?.name||t('staff')} · {displayDate(sale.date)}</>}
                    value={<>+{t('etb')} {sale.total.toLocaleString()}</>}
                    tone="good"
                  />
                ))}
              </div>
            )}
          </section>
          <section>
            <div className="section-head"><h2>{t('expenses')}</h2></div>
            {expenses.length === 0 ? <EmptyState icon="receipt_long">{t('noExpenses')}</EmptyState> : (
              <div className="list">
                {expenses.slice(0, 10).map(expense => (
                  <ListRow
                    key={expense.id}
                    title={<span className="capitalize">{expense.category}</span>}
                    meta={<>{expense.description || t('noDescription')} · {displayDate(expense.date)}</>}
                    value={<>−{t('etb')} {expense.amount.toLocaleString()}</>}
                    tone="bad"
                  />
                ))}
              </div>
            )}
          </section>
        </div>
        <section className="panel">
          <div className="section-head">
            <h2>{t('pettyCash')} <small>{t('currentBalance')}: {t('etb')} {pettyBalance.toLocaleString()}</small></h2>
            {posts && <div className="batch-buttons">
              <button type="button" className="secondary" onClick={()=>{setPettyType('In');setIsPettyModalOpen(true)}}>{t('addCash')}</button>
              <button type="button" className="secondary" onClick={()=>{setPettyType('Out');setIsPettyModalOpen(true)}}>{t('spendCash')}</button>
            </div>}
          </div>
          {pettyCash.length === 0 ? <EmptyState icon="account_balance_wallet">{t('noEntries')}</EmptyState> : (
            <div className="list">
              {[...pettyCash].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 10).map(item => (
                <ListRow
                  key={item.id}
                  title={item.description || (item.type === 'In' ? t('inflow') : t('outflow'))}
                  meta={displayDate(item.date)}
                  value={<>{item.type === 'In' ? '+' : '−'}{t('etb')} {Number(item.amount).toLocaleString()}</>}
                  tone={item.type === 'In' ? 'good' : 'bad'}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Petty Cash Modal */}
      {isPettyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsPettyModalOpen(false)}></div>
          <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="petty-title">
            <div className="section-head">
              <h2 id="petty-title">{pettyType === 'In' ? t('addCash') : t('spendCash')}</h2>
              <button type="button" className="icon-button" aria-label={t('close')} onClick={() => setIsPettyModalOpen(false)}>
                <span className="material-symbols-outlined" aria-hidden>close</span>
              </button>
            </div>

            <form onSubmit={handleAddPetty} className="space-y-6">
              <div>
                <label htmlFor="financials-pettyAmount">{t('totalAmount')}</label>
                <div className="relative">
                  <span className="input-prefix">{t('etb')}</span>
                  <input id="financials-pettyAmount"
                    type="number"
                    value={pettyAmount}
                    onChange={(e) => setPettyAmount(e.target.value)}
                    className="has-prefix"
                    placeholder="0.00"
                    autoFocus
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="financials-pettyDesc">{t('description')}</label>
                <input id="financials-pettyDesc"
                  type="text"
                  value={pettyDesc}
                  maxLength={2000}
                  onChange={(e) => setPettyDesc(e.target.value)}
                  className="w-full"
                  placeholder={pettyType === 'In' ? "Replenish drawer" : "Sugar, Milk, etc."}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="action w-full"
              >
                {saving ? t('saving') : t('confirm')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
