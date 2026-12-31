import { Link } from 'react-router-dom';
import { canOpen } from '../../lib/pages';
import { can } from "../../lib/permissions";
import { BatchReview } from "../../components/BatchReview";
import { DayLock } from "../../components/DayLock";
import {PageHeader} from '../../components/PageHeader'
import {businessDate} from '../../lib/business'
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../hooks/useLanguage';

import { useRealtime } from '../../hooks/useRealtime';
import { LoadingScreen } from '../../components/ui/LoadingScreen';

export const SalesDashboard: React.FC = () => {
  const { user } = useAuth();
  const { t,language } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    todayCollected: 0,
    todaySales: 0,
    weeklyData: [] as { day: string; amount: number }[]
  });

  // Realtime hook
  const orders = useRealtime<any[]>('pending_orders');
  const realtimeSales = useRealtime<any[]>('sales_records');

  useEffect(() => {
    if (realtimeSales !== undefined && orders !== undefined) {
      const mySales = (realtimeSales || []).filter(s => s.sold_by === user?.id);
      const today = businessDate();
      const todayRecords = mySales.filter(s => s.date === today);

      const deposits = new Map(orders.map(o=>[o.id,Number(o.advance_payment)]))
      const advances = orders.filter(o=>o.date===today && o.created_by===user?.id)
        .reduce((sum,o)=>sum+Number(o.advance_payment),0)
      const todayCollected = todayRecords.reduce((sum, s) => sum + Number(s.total) - (deposits.get(s.order_id) || 0), advances);
      const todaySales = todayRecords.length;

      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = businessDate(d);
        const daySales = mySales.filter(s => s.date === dateStr);
        days.push({
          day: new Date(dateStr+'T12:00:00').toLocaleDateString(language, { weekday: 'short' }),
          amount: daySales.length
        });
      }

      setStats({
        todayCollected,
        todaySales,
        weeklyData: days
      });
      setLoading(false);
    }
  }, [orders, realtimeSales, user?.id,language]);


  if (loading) return <LoadingScreen />;

  const maxAmount = Math.max(...stats.weeklyData.map(d => d.amount), 10);

  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen pb-24 font-manrope">
      <PageHeader title={t('dashboard')}></PageHeader>

      <main className="w-full max-w-7xl mx-auto px-4 md:px-8 space-y-8">
        {canOpen(user,'cashier') && <Link className="action home-action" to="/cashier"><span className="material-symbols-outlined" aria-hidden>point_of_sale</span>{t('pointOfSale')}</Link>}
        {(can(user,'day.close') || can(user,'day.reopen')) && <DayLock />}
        <div className="metrics">
          {[[t('todayCollected'),stats.todayCollected,t('etb')],[t('mySales'),stats.todaySales,'']].map(([label,value,unit])=><section key={label} className="metric"><div>{label}</div><strong>{value.toLocaleString()} <small>{unit}</small></strong></section>)}
        </div>
        {can(user,'batches.review') && <BatchReview />}
 <section className="glass rounded-3xl p-5 sm:p-6 md:p-8 premium-shadow">
          <div className="section-head"><h2>{language==='en'?'Sales by day':t('personalPerformance')}</h2></div>

          <div className="flex items-end h-[220px] gap-1.5 sm:gap-4 pb-2 mt-4">
            {stats.weeklyData.map((d, i) => (
              <div key={i} className="flex-1 h-full flex flex-col justify-end items-center group">
                <div className="mb-2 text-center transition-opacity opacity-70 group-hover:opacity-100 group-active:opacity-100">
                  <span className={`text-[10px] sm:text-xs font-black ${d.amount > 0 ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500'}`}>
                    {d.amount}
                  </span>
                </div>
                <div className="w-full max-w-[2.5rem] bg-primary group-hover:from-primary group-hover:to-primary rounded-t-lg sm:rounded-t-xl transition-all shadow-sm"
                  style={{ height: `${(d.amount / maxAmount) * 75}%`, minHeight: 0 }}
                ></div>
                <div className="mt-2 sm:mt-3 text-center w-full border-t border-slate-100 dark:border-slate-800/50 pt-2">
                  <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-slate-500">{d.day}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        </main>
    </div>
  );
};
