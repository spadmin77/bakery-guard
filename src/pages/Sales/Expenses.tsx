import {displayDate} from '../../lib/business'
import {PageHeader} from '../../components/PageHeader'
import { ListRow } from '../../components/ui/List';
import {businessDate} from '../../lib/business'
import React, { useState, useEffect } from 'react';
import { vibrateConfirm } from '../../lib/haptics';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../lib/permissions';
import { storage } from '../../lib/storage';
import { useLanguage } from '../../hooks/useLanguage';
import { useRealtime } from '../../hooks/useRealtime';

interface Expense {
  id: string;
  date: string;
  category: string;
  amount: number;
  description?: string;
  logged_by: string | null;
  created_at?: string;
}

export const Expenses: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [desc, setDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [history, setHistory] = useState<Expense[]>([]);
  const [isLocked, setIsLocked] = useState(false);

  const categories = [
    { label: t('cleaning'), value: 'cleaning', icon: 'cleaning_services' },
    { label: t('transport'), value: 'transport', icon: 'local_shipping' },
    { label: t('utilities'), value: 'utilities', icon: 'bolt' },
    { label: t('maintenance'), value: 'maintenance', icon: 'build' },
    { label: t('misc'), value: 'misc', icon: 'category' },
  ];

  // Realtime hook
  const realtimeExpenses = useRealtime<Expense[]>('expenses_records');
  const realtimeLocks = useRealtime<any[]>('day_locks');

  useEffect(() => {
    if (realtimeLocks) {
      const today = businessDate();
      setIsLocked(realtimeLocks.some((l: any) => l.date === today));
    }
  }, [realtimeLocks]);

  useEffect(() => {
    if (realtimeExpenses !== undefined) {
      // Sort history: Most recent first (descending date)
      const sorted = [...(realtimeExpenses || [])].sort((a, b) =>
        new Date(b.created_at || b.date).getTime() - new Date(a.created_at || a.date).getTime()
      );
      setHistory(sorted);
    }
  }, [realtimeExpenses]);

  const isFormValid = amount && category && parseFloat(amount) > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;
    vibrateConfirm();
    setSaving(true);

    const newExpense: Expense = {
      id: crypto.randomUUID(),
      date: businessDate(),
      category,
      amount: parseFloat(amount),
      description: desc,
      logged_by: user?.id || null,
    };

    try {
      // Use storage.add for atomic & optimistic updates
      await storage.add('expenses_records', newExpense);

      setAmount('');
      setCategory('');
      setDesc('');
      setSaving(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('Failed to save expense:', err);
      setSaving(false);
    }
  };

  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen pb-24 font-manrope">
      {/* Header */}
      <PageHeader title={t('expenses')}></PageHeader>

      <main className="narrow space-y-8">

        {/* Form */}
        <div className="relative" hidden={!can(user, 'expenses.record')}>
          <form onSubmit={handleSubmit} className="glass rounded-[2rem] p-6 md:p-8 premium-shadow space-y-6 border border-slate-200/50 dark:border-slate-800/50">

            <div className="space-y-2">
              <label htmlFor="expense-category" className="text-xs font-bold uppercase">{t('category')}</label>
              <select id="expense-category" required value={category} onChange={e => setCategory(e.target.value)}
                className="w-full rounded-xl border p-3 bg-white dark:bg-slate-800">
                <option disabled hidden value="">{t('selectCategory')}</option>
                {categories.map(cat => <option key={cat.value} value={cat.value}>{cat.label}</option>)}
              </select>
            </div>

            {/* Amount */}
            <div className="space-y-4">
              <label htmlFor="expenses-amount">{t('total')}</label>
              <div className="relative group/input">
                <span className="input-prefix">{t('etb')}</span>
                <input id="expenses-amount"
                  type="number"
                  inputMode="decimal"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="has-prefix"
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-4">
              <label htmlFor="expenses-desc">{t('description')} <small>({t('optional')})</small></label>
              <textarea id="expenses-desc"
                value={desc}
                maxLength={2000}
                onChange={e => setDesc(e.target.value)}
                placeholder={t('whatFor')}
                rows={2}
              />
            </div>

            <button
              type="submit"
              disabled={!isFormValid || saving || isLocked}
              className="action w-full"
            >
              {saved ? (
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined" aria-hidden>check_circle</span> {t('received')}!
                </div>
              ) : saving ? (
                 <div className="flex items-center gap-3">
                   <div className="w-5 h-5 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
                   {t('saving')}
                 </div>
              ) : isLocked ? (
                 <div className="flex items-center gap-2">
                   <span className="material-symbols-outlined" aria-hidden>lock</span> {t('dayLocked')}
                 </div>
              ) : (
                 <><span className="material-symbols-outlined" aria-hidden>add</span> {t('add')} {t('expenses')}</>
              )}
            </button>
          </form>
        </div>

        {/* History */}
        {history.length > 0 && (
          <section className="panel">
            <div className="section-head"><h2>{t('history')} <small>{t('last30Days')}</small></h2></div>
            <div className="list">
              {history.slice(0, 10).map((exp) => {
                const cat = categories.find(c => c.value === exp.category);
                return (
                  <ListRow
                    key={exp.id}
                    icon={cat?.icon || 'receipt_long'}
                    title={cat?.label || exp.category}
                    meta={<>{exp.description && <>{exp.description} · </>}{displayDate(exp.date)}</>}
                    value={<>{t('etb')} {Number(exp.amount).toFixed(2)}</>}
                  />
                );
              })}
            </div>
          </section>
        )}
      </main>

    </div>
  );
};
