import {displayDate} from '../../lib/business'
import {PageHeader} from '../../components/PageHeader'
import {businessDate} from '../../lib/business'
import React, { useState, useEffect } from 'react';
import { vibrateConfirm, vibrateShort } from '../../lib/haptics';
import { useAuth } from '../../context/AuthContext';
import { storage } from '../../lib/storage';
import { useLanguage } from '../../hooks/useLanguage';
import { useRealtime } from '../../hooks/useRealtime';
import { ReceiptModal } from '../../components/ui/ReceiptModal';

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
  const [activeReceipt, setActiveReceipt] = useState<any>(null);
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

      // SHOW RECEIPT
      setActiveReceipt({
        ...newExpense,
        total: newExpense.amount, // Ensure total is passed
        type: 'expense',
        description: desc
      });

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

      <main className="w-full max-w-3xl mx-auto px-4 md:px-8 space-y-8">

        {/* Form */}
        <div className="relative">
          <form onSubmit={handleSubmit} className="glass rounded-[2rem] p-6 md:p-8 premium-shadow space-y-6 border border-slate-200/50 dark:border-slate-800/50">

            {/* Category */}
            <div className="space-y-4">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2 px-1">
                <span className="material-symbols-outlined text-[16px]">sell</span> {t('category')}
              </label>
              <div className="flex flex-wrap gap-3">
                {categories.map(cat => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => { setCategory(cat.value); vibrateShort(); }}
                    className={`px-5 py-3 rounded-xl font-bold text-[13px] flex items-center gap-2.5 transition-all outline-none border-2 active:scale-95 ${
                      category === cat.value
                        ? 'bg-primary border-primary text-white shadow-md'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">{cat.icon}</span>
                    <span className="text-sm">{cat.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Amount */}
            <div className="space-y-4">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2 px-1">
                <span className="material-symbols-outlined text-[16px]">payments</span> {t('total')}
              </label>
              <div className="relative group/input">
                <span className={`absolute left-6 top-1/2 -translate-y-1/2 font-black text-lg transition-colors duration-300 ${category ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>{t('etb')}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-20 pr-6 py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-800 text-2xl font-black bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 transition-all duration-300 focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 tracking-tight"
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-4">
               <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2 px-1">
                <span className="material-symbols-outlined text-[16px]">notes</span> {t('description')} <span className="font-normal opacity-50 lowercase transition-opacity duration-300">({t('optional')})</span>
              </label>
              <textarea
                value={desc}
                onChange={e => setDesc(e.target.value)}
                placeholder={t('whatFor')}
                rows={2}
                className="w-full p-5 rounded-[1.5rem] border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold focus:border-indigo-500 focus:outline-none transition-all resize-none shadow-inner"
              />
            </div>

            <button
              type="submit"
              disabled={!isFormValid || saving || isLocked}
              className={`w-full py-5 flex items-center justify-center gap-3 rounded-[1.5rem] font-black text-xl transition-all active:scale-[0.98] ${
                isFormValid && !isLocked
                  ? 'bg-primary text-white shadow-xl hover:shadow-2xl hover:-translate-y-0.5'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed border-2 border-dashed border-slate-200 dark:border-slate-700'
              }`}
            >
              {saved ? (
                <div className="flex items-center gap-2 animate-bounce">
                  <span className="material-symbols-outlined font-black">check_circle</span> {t('received')}!
                </div>
              ) : saving ? (
                 <div className="flex items-center gap-3">
                   <div className="w-5 h-5 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
                   {t('saving')}
                 </div>
              ) : isLocked ? (
                 <div className="flex items-center gap-2 text-red-500">
                   <span className="material-symbols-outlined font-black">lock</span> {t('dayLocked')}
                 </div>
              ) : (
                 <><span className="material-symbols-outlined font-black">add</span> {t('add')} {t('expenses')}</>
              )}
            </button>
          </form>
        </div>

        {/* History */}
        {history.length > 0 && (
          <section className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <h2 className="text-sm font-black text-slate-500 uppercase tracking-[0.2em]">{t('history')} Log</h2>
              <span className="text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-1 rounded-md">{t('last30Days')}</span>
            </div>
            <div className="grid gap-3">
              {history.slice(0, 10).map((exp) => {
                const cat = categories.find(c => c.value === exp.category);
                return (
                  <div key={exp.id}
                    className="glass rounded-[1rem] p-4 premium-shadow flex items-center gap-4 hover:border-primary/30 transition-colors duration-300 cursor-pointer border border-transparent"
                    onClick={() => { vibrateShort(); setActiveReceipt({...exp, type: 'expense', total: exp.amount}); }}
                  >
                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0">
                      <span className="material-symbols-outlined text-[18px]">{cat?.icon || 'receipt_long'}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-black text-slate-900 dark:text-slate-100">{cat?.label || exp.category}</h4>
                      {exp.description && (
                         <p className="text-xs font-semibold text-slate-500 truncate mt-0.5">{exp.description}</p>
                      )}
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{displayDate(exp.date)}</span>
                      </div>
                    </div>
                    <div className="font-black text-slate-900 dark:text-white text-base tracking-tight shrink-0">
                      <span className="text-slate-500 font-bold text-sm mr-1">{t('etb')}</span>
                      {Number(exp.amount).toFixed(2)}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <ReceiptModal
        isOpen={!!activeReceipt}
        onClose={() => setActiveReceipt(null)}
        data={activeReceipt}
      />
    </div>
  );
};
