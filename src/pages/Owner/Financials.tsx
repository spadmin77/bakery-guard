import { useAuth } from '../../context/AuthContext';
import {displayDate} from '../../lib/business'
import {PageHeader} from '../../components/PageHeader'
import {businessDate} from '../../lib/business'
import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { vibrateShort } from '../../lib/haptics';
import { useRealtime } from '../../hooks/useRealtime';
import { storage } from '../../lib/storage';

export const Financials: React.FC = () => {

  const owner = useAuth().user?.role === "Owner";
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
    if (!owner || !pettyAmount || isNaN(Number(pettyAmount))) return;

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

      <PageHeader title={t('financials')}></PageHeader>

      <main className="w-full max-w-7xl mx-auto px-4 md:px-8 space-y-8">

        <div className="metrics">
 {[[t('netProfit'),netProfit,'account_balance_wallet'],[t('sales'),totalRevenue,'trending_up'],[t('expenses'),totalExpenses+totalPettyOut,'trending_down'],[t('pettyCash'),pettyBalance,'payments']].map(([label,amount,icon])=><section className="metric" key={icon}><div><span className="material-symbols-outlined" aria-hidden>{icon}</span>{label}</div><strong>{amount.toLocaleString()} <small>{t('etb')}</small></strong></section>)}
 </div>
 {owner && <div className="batch-buttons">
 <button className="action" onClick={()=>{setPettyType('In');setIsPettyModalOpen(true)}}>{t('addCash')}</button>
 <button className="secondary" onClick={()=>{setPettyType('Out');setIsPettyModalOpen(true)}}>{t('spendCash')}</button>
 </div>}
 {/* Ledgers Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Sales Ledger */}
          <section className="glass rounded-3xl p-6 md:p-8 premium-shadow">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800/50">
              <span className="material-symbols-outlined text-2xl text-green-500">point_of_sale</span>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-widest">{t('sales')} {t('ledger')}</h2>
            </div>
            <div className="space-y-4">
              {sales.length === 0 ? (
                <div className="p-8 text-center text-slate-500 font-medium bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">{t('noSales')}</div>
              ) : (
                sales.slice(0, 10).map(sale => (
                  <div key={sale.id} className="flex justify-between items-center p-4 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{sale.product_type}</h4>
                      <p className="text-xs text-slate-500 font-medium mt-1">{sale.qty} {t('units')} • {staff?.find(person=>person.id===sale.sold_by)?.name||t('staff')}</p>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-green-500">+{t('etb')} {sale.total.toLocaleString()}</div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">{displayDate(sale.date)}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Expenses Ledger */}
          <section className="glass rounded-3xl p-6 md:p-8 premium-shadow">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800/50">
              <span className="material-symbols-outlined text-2xl text-red-500">receipt_long</span>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-widest">{t('expenses')} {t('ledger')}</h2>
            </div>
            <div className="space-y-4">
              {expenses.length === 0 ? (
                <div className="p-8 text-center text-slate-500 font-medium bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">{t('noExpenses')}</div>
              ) : (
                expenses.slice(0, 10).map(expense => (
                  <div key={expense.id} className="flex justify-between items-center p-4 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm capitalize">{expense.category}</h4>
                      <p className="text-xs text-slate-500 font-medium mt-1 truncate max-w-[150px] sm:max-w-[200px]">{expense.description || t('noDescription')}</p>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-red-500">-{t('etb')} {expense.amount.toLocaleString()}</div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">{displayDate(expense.date)}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Petty Cash Ledger */}
          <section className="glass rounded-3xl p-6 md:p-8 premium-shadow lg:col-span-2">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800/50">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-2xl text-amber-500">account_balance_wallet</span>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-widest">{t('pettyCash')} {t('ledger')}</h2>
              </div>
              <div className="text-right">
                 <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">{t('currentBalance')}</span>
                 <span className="text-sm font-black text-amber-600">{t('etb')} {pettyBalance.toLocaleString()}</span>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pettyCash.length === 0 ? (
                <div className="col-span-2 p-8 text-center text-slate-500 font-medium bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">{t('noNotifications')}</div>
              ) : (
                [...pettyCash].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 10).map(item => (
                  <div key={item.id} className="flex justify-between items-center p-4 rounded-2xl bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 hover:border-amber-500/30 transition-all shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs ${item.type === 'In' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                        <span className="material-symbols-outlined text-sm">{item.type === 'In' ? 'add' : 'remove'}</span>
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs">{item.description || (item.type === 'In' ? t('inflow') : t('outflow'))}</h4>
                        <p className="text-[10px] text-slate-500 font-medium">{displayDate(item.date)}</p>
                      </div>
                    </div>
                    <div className={`font-black text-sm ${item.type === 'In' ? 'text-green-500' : 'text-red-500'}`}>
                      {item.type === 'In' ? '+' : '-'} {t('etb')} {Number(item.amount).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Petty Cash Modal */}
      {isPettyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsPettyModalOpen(false)}></div>
          <div className="glass-dark w-full max-w-md p-8 rounded-[2.5rem] relative z-10 animate-in zoom-in-95 duration-200 shadow-2xl border border-white/10">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xl font-black text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-500">payments</span>
                {pettyType === 'In' ? t('addCash') : t('spendCash')}
              </h3>
              <button onClick={() => setIsPettyModalOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleAddPetty} className="space-y-6">
              <div>
                <label htmlFor="financials-pettyAmount" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{t('price')}</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">{t('etb')}</span>
                  <input id="financials-pettyAmount"
                    type="number"
                    value={pettyAmount}
                    onChange={(e) => setPettyAmount(e.target.value)}
                    className="w-full pl-14 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl text-white font-bold focus:ring-2 focus:ring-amber-500 outline-none"
                    placeholder="0.00"
                    autoFocus
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="financials-pettyDesc" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{t('description')}</label>
                <input id="financials-pettyDesc"
                  type="text"
                  value={pettyDesc}
                  onChange={(e) => setPettyDesc(e.target.value)}
                  className="w-full px-4 py-4 bg-white/5 border border-white/10 rounded-2xl text-white font-bold focus:ring-2 focus:ring-amber-500 outline-none"
                  placeholder={pettyType === 'In' ? "Replenish drawer" : "Sugar, Milk, etc."}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-5 rounded-2xl bg-amber-500 text-white font-black uppercase tracking-widest shadow-lg shadow-amber-500/20 active:scale-95 transition-all disabled:opacity-50"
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
