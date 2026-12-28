import {PageHeader} from '../../components/PageHeader'
import {businessDate} from '../../lib/business'
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../hooks/useLanguage';

import { useRealtime } from '../../hooks/useRealtime';
import { LoadingScreen } from '../../components/ui/LoadingScreen';

export const BakerDashboard: React.FC = () => {
  const { user } = useAuth();
  const { t,language } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    todayTotal: 0,
    pendingTotal: 0,
    confirmedTotal: 0,
    rejectedTotal: 0,
    weeklyData: [] as { day: string; qty: number }[]
  });

  const rejected=useRealtime<any[]>('rejected_batches')
  const realtimeBatches = useRealtime<any[]>('pending_batches');
  const realtimeConfirmed = useRealtime<any[]>('confirmed_production');
  const realtimeTargets = useRealtime<any[]>('production_targets');

  useEffect(() => {
    if (realtimeBatches !== undefined && realtimeConfirmed !== undefined) {
      const myBatches = (realtimeBatches || []).filter(b => b.submitted_by === user?.id);

      const myPending = myBatches.filter(b => b.status === 'Pending' || b.status === 'Pending Approval');
      const myRejected = (rejected||[]).filter(b=>b.submitted_by===user?.id);

      const myConfirmed = [
        ...(realtimeConfirmed || []).filter(b => b.submitted_by === user?.id),
        ...myBatches.filter(b => b.status === 'Confirmed')
      ];

      const allMyRecords = [...myPending, ...myRejected, ...myConfirmed];

      const today = businessDate();
      const todayProd = allMyRecords.filter(b => (b.date || b.created_at?.split('T')[0]) === today);
      const todayTotal = todayProd.length;

      const pendingTotal = myPending.length;
      const confirmedTotal = myConfirmed.length;
      const rejectedTotal = myRejected.length;

      // Weekly trend (last 7 days)
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = businessDate(d);
        const dayProd = allMyRecords.filter(b => (b.date || b.created_at?.split('T')[0]) === dateStr);
        days.push({
          day: new Date(dateStr+'T12:00:00').toLocaleDateString(language, { weekday: 'short' }),
          qty: dayProd.length
        });
      }

      setStats({
        todayTotal,
        pendingTotal,
        confirmedTotal,
        rejectedTotal,
        weeklyData: days
      });
      setLoading(false);
    }
  }, [realtimeBatches, realtimeConfirmed, rejected, user?.id,language]);

  const todayTargets = (realtimeTargets || []).filter(t => t.date === businessDate());

  // Calculate specific product progress
  const productProgress = todayTargets.map(target => {
    const today = businessDate();
    const actual = [
      ...(realtimeConfirmed || []),
      ...(realtimeBatches || []).filter(b => b.status === 'Confirmed')
    ].filter(b =>
      b.product_type === target.product_type &&
      (b.date || b.created_at?.split('T')[0]) === today
    ).reduce((sum, b) => sum + (b.produced_qty || 0), 0);

    return {
      ...target,
      actual,
      percent: target.target_qty > 0 ? Math.round((actual / target.target_qty) * 100) : 0
    };
  });

  if (loading) return <LoadingScreen />;

  const maxQty = Math.max(...stats.weeklyData.map(d => d.qty), 10);

  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen pb-24 font-manrope">
      <PageHeader title={t('dashboard')}></PageHeader>

      <main className="w-full max-w-7xl mx-auto px-4 md:px-8 space-y-8">
        <div className="grid gap-4">
 {[[t('todayProduction'),stats.todayTotal,'bakery_dining'],[t('myProduction'),stats.confirmedTotal,'task_alt']].map(([label,value,icon])=><div key={icon} className="metric"><div><span className="material-symbols-outlined" aria-hidden>{icon}</span>{label}</div><strong>{value.toLocaleString()} {icon==='payments'&&<small>{t('etb')}</small>}</strong></div>)}
 </div>
 <section className="glass rounded-3xl p-5 sm:p-6 md:p-8 premium-shadow">
          <div className="flex items-center gap-3 mb-6 sm:mb-8 pb-4 border-b border-slate-100 dark:border-slate-800/50">
             <span className="material-symbols-outlined text-primary text-2xl">trending_up</span>
             <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-widest leading-tight">{language==='en'?'Batches by day':t('personalPerformance')}</h2>
          </div>

          <div className="flex items-end h-[220px] gap-1.5 sm:gap-4 pb-2 mt-4">
            {stats.weeklyData.map((d, i) => (
              <div key={i} className="flex-1 h-full flex flex-col justify-end items-center group">
                <div className="mb-2 text-center transition-opacity opacity-70 group-hover:opacity-100 group-active:opacity-100">
                  <span className={`text-[10px] sm:text-xs font-black ${d.qty > 0 ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500'}`}>
                    {d.qty}
                  </span>
                </div>
                <div className="w-full max-w-[2.5rem] bg-primary group-hover:from-primary group-hover:to-primary rounded-t-lg sm:rounded-t-xl transition-all shadow-sm"
                  style={{ height: `${(d.qty / maxQty) * 75}%`, minHeight: 0 }}
                ></div>
                <div className="mt-2 sm:mt-3 text-center w-full border-t-[3px] border-slate-100 dark:border-slate-800/50 pt-2">
                  <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-slate-500">{d.day}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {productProgress.length > 0 && (
          <section className="glass rounded-3xl p-6 md:p-8 premium-shadow">
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-primary/10">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-primary text-2xl">target</span>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-widest">{t('productionTargets')}</h2>
              </div>
              <span className="text-[10px] font-black bg-primary/10 text-primary px-3 py-1 rounded-full uppercase tracking-tighter">
                {new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-8">
              {productProgress.map((p, idx) => (
                <div key={idx} className="space-y-3 group">
                  <div className="flex justify-between items-end">
                    <div className="space-y-0.5">
                      <span className="text-xs font-black text-slate-400 uppercase tracking-widest block">{t('target')}</span>
                      <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100">{p.product_type}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-lg font-black text-primary">{p.actual}</span>
                      <span className="text-xs font-bold text-slate-400 ml-1">/ {p.target_qty}</span>
                    </div>
                  </div>

                  <div className="h-3 w-full bg-slate-100 dark:bg-slate-800/50 rounded-full overflow-hidden relative">
                    <div
                      className={`h-full transition-all duration-1000 ease-out rounded-full shadow-inner ${
                        p.percent >= 100
                        ? 'bg-emerald-700'
                        : 'bg-primary'
                      }`}
                      style={{ width: `${Math.min(100, p.percent)}%` }}
                    ></div>
                  </div>

                  <div className="flex justify-between text-[10px] font-extrabold uppercase tracking-widest">
                    <span className={p.percent >= 100 ? 'text-green-500' : 'text-slate-400'}>
                      {p.percent >= 100 ? t('confirmed') : `${p.percent}% ${t('progress')}`}
                    </span>
                    {p.target_qty - p.actual > 0 && (
                      <span className="text-primary italic">
                        {p.target_qty - p.actual} {t('remaining')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="panel setting-line"><span>{t('pending')} <strong>{stats.pendingTotal}</strong></span><span>{t('rejected')} <strong>{stats.rejectedTotal}</strong></span></section>
 </main>
    </div>
  );
};
