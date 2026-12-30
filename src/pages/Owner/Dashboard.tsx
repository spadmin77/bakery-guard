import { canOpen } from "../../lib/pages";
import { canReviewBatches, managesOperations } from "../../types";
import {PageHeader} from '../../components/PageHeader'
import {businessDate} from '../../lib/business'
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../hooks/useLanguage';
import { useRealtime } from '../../hooks/useRealtime';
import { storage } from '../../lib/storage';
import { vibrateShort, vibrateConfirm } from '../../lib/haptics';
import { LoadingScreen } from '../../components/ui/LoadingScreen';
import { AuditReport } from '../../components/ui/AuditReport';
import { aggregateProduction, getProductName } from '../../lib/productUtils';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [changeRequests, setChangeRequests] = useState<any[]>([]);
  const [totalSales, setTotalSales] = useState(0);
  const [staffMap, setStaffMap] = useState<Record<string, string>>({});
  const [isLocked, setIsLocked] = useState(true);
  const [slowProducts, setSlowProducts] = useState<any[]>([]);
  const [auditPeriod, setAuditPeriod] = useState<'day' | 'week' | 'month' | 'year'>('day');
  const [auditSales, setAuditSales] = useState<any[]>([]);
  const [auditProduction, setAuditProduction] = useState<any[]>([]);
  const [auditExpenses, setAuditExpenses] = useState<any[]>([]);
  const [auditWaste, setAuditWaste] = useState<any[]>([]);
  const [productMenu, setProductMenu] = useState<any[]>([]);
  const [lockTime, setLockTime] = useState<string | null>(null);
  const [requestSearch, setRequestSearch] = useState('');

  const realtimeBatches = useRealtime<any[]>('pending_batches');
  const realtimeConfirmed = useRealtime<any[]>('confirmed_production');
  const realtimeOrders = useRealtime<any[]>('pending_orders');
  const realtimeSales = useRealtime<any[]>('sales_records');
  const realtimeStaff = useRealtime<any[]>('staff_members');
  const realtimeLocks = useRealtime<any[]>('day_locks');
  const realtimeRequests = useRealtime<any[]>('change_requests');
  const realtimeMenu = useRealtime<any[]>('product_menu');
  const realtimeTargets = useRealtime<any[]>('production_targets');
  const realtimeWaste = useRealtime<any[]>('waste_records');
  const petty = useRealtime<any[]>('petty_cash')
  const realtimeExpenses = useRealtime<any[]>('expenses_records');

  const [dailyTargets, setDailyTargets] = useState<any[]>([]);
  const [dailyWaste, setDailyWaste] = useState<any[]>([]);

  const processData = () => {
    if (realtimeSales === undefined || realtimeBatches === undefined || realtimeConfirmed === undefined || realtimeOrders === undefined || realtimeStaff === undefined) {
      return;
    }
    const today = businessDate();

    setApprovals([...realtimeBatches].filter(b => b.status === 'Pending').sort((a, b) => (b.date || '').localeCompare(a.date || '')));

    // Combine regular change requests with NEW product requests
    const pRequests = (realtimeRequests || []).filter(r => r.status === 'Pending');
    const newProductRequests = (realtimeMenu || [])
      .filter(p => p.status === 'Pending')
      .map(p => ({
        id: p.id,
        product_id: p.id,
        request_type: 'New Product',
        new_value: p.name,
        requested_by: p.added_by || 'Baker',
        status: 'Pending',
        created_at: p.created_at
      }));

    setChangeRequests([...pRequests, ...newProductRequests]);

    const salesArr = (realtimeSales || []).filter(s => (s.date || s.created_at?.split('T')[0]) === today);
    const revenue = salesArr.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
    setTotalSales(revenue);

    const sMap: Record<string, string> = {};
    (realtimeStaff || []).forEach((s: any) => {
      sMap[s.id] = s.name;
    });
    setStaffMap(sMap);

    const todayLock = (realtimeLocks || []).find((l: any) => l.date === today);
    setIsLocked(!!todayLock);
    setLockTime(todayLock ? new Date(todayLock.created_at).toLocaleTimeString() : null);

    const inventory=aggregateProduction(realtimeConfirmed||[])
    const low=(realtimeMenu||[]).filter(p=>p.status==='Confirmed' && Number(p.min_stock)>0).map(p=>({
      name:getProductName(p,language),uom:p.uom,stock:inventory.find(b=>b.product_type===p.name)?.qty||0,threshold:Number(p.min_stock)
    })).filter(p=>p.stock<p.threshold).sort((a,b)=>a.stock-b.stock)
    setSlowProducts(low)
    // Process targets and waste
    const targetArr = (realtimeTargets || []).filter(t => t.date === today);
    const wasteArr = (realtimeWaste || []).filter(w => w.date === today);
    setDailyTargets(targetArr);
    setDailyWaste(wasteArr);

    setLoading(false);
  };

  const fetchAuditData = () => {
    const now = new Date();
    const startDate = new Date();

    if (auditPeriod === 'week') startDate.setDate(now.getDate() - 6);
    else if (auditPeriod === 'month') startDate.setMonth(now.getMonth() - 1);
    else if (auditPeriod === 'year') startDate.setFullYear(now.getFullYear()-1)
    const startISO = businessDate(startDate)
    // For day, week, month - use the global realtime cache
    // Day uses exact-date match (===) so future records never bleed in;
    // week/month use >= as before.
    const filterByDate = (arr: any[]) => {
      const items = arr || [];
      if (auditPeriod === 'day') {
        return items.filter(item => (item.date || item.created_at?.split('T')[0]) === startISO);
      }
      return items.filter(item => (item.date || item.created_at?.split('T')[0]) >= startISO);
    };

    setAuditSales(filterByDate(realtimeSales || []));
    setAuditProduction((realtimeConfirmed || []).filter(item => {
      const d = item.date || item.created_at?.split('T')[0];
      return auditPeriod === 'day' ? d === startISO : d >= startISO;
    }));
    setAuditExpenses(filterByDate([...(realtimeExpenses || []),...(petty||[]).filter(p=>p.type==='Out')]));
    setAuditWaste(filterByDate(realtimeWaste || []));
    setProductMenu(realtimeMenu || []);
  };

  useEffect(() => {
    processData();
  }, [realtimeBatches, realtimeConfirmed, realtimeOrders, realtimeSales, realtimeStaff, realtimeLocks, realtimeRequests, realtimeTargets, realtimeWaste, realtimeMenu, language, user]);

  useEffect(() => {
    fetchAuditData();
  }, [auditPeriod, realtimeSales, realtimeConfirmed, realtimeWaste, realtimeExpenses, petty, realtimeMenu]);


  const handleApprove = async (batch: any) => {
    try {
      vibrateConfirm();
      await storage.update('pending_batches', batch.id, {
        status: 'Confirmed',
        confirmed_at: new Date().toISOString()
      });
      setApprovals(prev => prev.filter(b => b.id !== batch.id));
    } catch (e: any) {
      alert(e.message || t('syncError'));
    }
  };

  const handleDecline = async (batchId: string) => {
    if (!window.confirm(t('decline') + '?')) return;
    try {
      vibrateShort();
      await storage.update('pending_batches', batchId, {
        status: 'Rejected'
      });
      setApprovals(prev => prev.filter(b => b.id !== batchId));
    } catch (e: any) {
      alert(e.message || t('syncError'));
    }
  };

  const handleApproveRequest = async (request: any) => {
    try {
      vibrateConfirm();
      if (request.request_type === 'New Product') {
        const product = productMenu.find(p => p.id === request.product_id);
        if (product) {
          await storage.update('product_menu', product.id, { status: 'Confirmed' });
        }
      } else {
        await storage.rpc('approve_change',{request_id:request.id});
      }
      setChangeRequests(prev => prev.filter(r => r.id !== request.id));
    } catch (e: any) {
      alert(e.message || t('syncError'));
    }
  };

  const handleRejectRequest = async (request: any) => {
    if (!window.confirm(t('decline') + '?')) return;
    try {
      vibrateShort();
      if (request.request_type === 'New Product') {
        await storage.delete('product_menu', request.product_id);
      } else {
        await storage.update('change_requests', request.id, { status: 'Rejected' });
      }
      setChangeRequests(prev => prev.filter(r => r.id !== request.id));
    } catch (e: any) {
      alert(e.message || t('syncError'));
    }
  };

  const handleDeleteSale = async (id: string) => {
    if (!user || user.role !== 'Owner') return;
    if (window.confirm("Are you sure you want to reverse this direct sale and restore stock?")) {
      try {
        await storage.rpc('reverse_sale',{sale_id:id});
      } catch (e: any) {
        alert(e.message || t('syncError'));
      }
    }
  };

  const handleDeleteProduction = async (id: string) => {
    if (!user || user.role !== 'Owner') return;
    if (window.confirm("Are you sure you want to delete this confirmed production batch? This action cannot be undone.")) {
      try {
        await storage.delete('confirmed_production', id);
      } catch (e: any) {
        alert(e.message || t('syncError'));
      }
    }
  };


  const toggleLock = async () => {
    if (!managesOperations(user?.role) || !user) return;
    const today = businessDate();
    try {
      vibrateConfirm();
      if (!isLocked) { // Currently OPEN -> CLOSE it (Create row)
        await storage.add('day_locks', {
           id: crypto.randomUUID(),
           date: today,
           locked_by: user?.id
        });
        setIsLocked(true);
      } else { // Currently CLOSED -> OPEN it (Delete row)
        const todayLock = (realtimeLocks || []).find((l: any) => l.date === today);
        if (todayLock) {
           await storage.delete('day_locks', todayLock.id);
        }
        setIsLocked(false);
      }
    } catch (e: any) {
      alert(e.message || t('syncError'));
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen pb-24 font-manrope transition-colors duration-300">
      <PageHeader title={t('dashboard')}></PageHeader>

      <main className="w-full max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-10">
        <section className="daily-summary">
 <div className="shop-line">
 <span className={isLocked?'closed':'open'}>{isLocked?t('shopClosed'):t('shopOpen')} {lockTime && <small>{lockTime}</small>}</span>
 <button className="secondary" onClick={toggleLock}><span className="material-symbols-outlined" aria-hidden>{isLocked?'lock_open':'lock'}</span>{isLocked?t('unlockDay'):t('lockDay')}</button>
 </div>
 <div className="metrics">
 {[
 [t('totalSales'),totalSales.toLocaleString(),t('etb'),'payments'],
 [t('productionTargets'),dailyTargets.length,t('items'),'track_changes'],
 [t('pending'),approvals.length,'','pending_actions'],
 [t('waste'),dailyWaste.reduce((sum,w)=>sum+Number(w.qty),0),t('units'),'delete_sweep']
 ].map(([name,value,unit,icon])=><section className="metric" key={icon}><div><span className="material-symbols-outlined" aria-hidden>{icon}</span>{name}</div><strong>{value} <small>{unit}</small></strong></section>)}
 </div></section>
 {/* Target vs Actual Grid */}
        {dailyTargets.length > 0 && (
          <div className="space-y-6 animate-fade-in">
            <h3 className="text-lg md:text-xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">analytics</span>
              {t('productionTargets')} vs {t('actual')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {dailyTargets.map(target => {
                const actualQty=(realtimeConfirmed||[]).filter(b=>b.product_type===target.product_type && b.date===target.date).reduce((sum,b)=>sum+Number(b.produced_qty),0)
                const progress = Math.min((actualQty / target.target_qty) * 100, 100);
                const isOver = actualQty >= target.target_qty;

                return (
                  <div key={target.id} className="glass p-6 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 premium-shadow">
                    <div className="flex justify-between items-start mb-4">
                      <h4 className="font-extrabold text-slate-900 dark:text-slate-100">{target.product_type}</h4>
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${isOver ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}`}>
                        {isOver ? 'Met' : 'Pending'}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-xs font-bold text-slate-500">
                        <span>{actualQty} / {target.target_qty} {t('units')}</span>
                        <span>{Math.round((actualQty / (target.target_qty || 1)) * 100)}%</span>
                      </div>
                      <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-1000 ${isOver ? 'bg-emerald-500' : 'bg-primary'}`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{t('variance')}</p>
                        <p className={`font-bold ${actualQty - target.target_qty >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                          {actualQty - target.target_qty > 0 ? '+' : ''}{actualQty - target.target_qty}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{t('target')}</p>
                        <p className="font-bold text-slate-600 dark:text-slate-300">{target.target_qty}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="review-grid">
          {/* Approvals Section */}
          <section className="space-y-4">
            <h2 className="text-lg md:text-xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span className="material-symbols-outlined text-amber-500">inventory</span> {t('pendingApprovals')}
            </h2>
            <div className="space-y-4">
              {approvals.length === 0 ? (
                <div className="empty-panel"><span className="material-symbols-outlined" aria-hidden>task_alt</span>{t('noPendingApprovals')}</div>
 ) : approvals.map(batch => <div key={batch.id} className="batch-row">
 <div><h3>{batch.product_type}</h3><p>{batch.qty} {t('units')} · {staffMap[batch.submitted_by] || t('staff')}</p>
 {batch.materials?.map((m:{id:string;item_name:string;qty:number;uom:string})=><small key={m.id} className="block">{m.item_name} · −{m.qty} {m.uom}</small>)}</div>
 {canReviewBatches(user) && <div className="batch-buttons"><button className="secondary" onClick={()=>handleDecline(batch.id)}>{t('decline')}</button>
 <button className="action" onClick={()=>handleApprove(batch)}>{t('approve')}</button></div>}
 </div>)}</div></section>
 {/* Business Rules & Alerts */}
          <section className="space-y-4">
            <h2 className="text-lg md:text-xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">monitoring</span> {t('stockAlerts')}
            </h2>
            <div>
 {slowProducts.length===0?<div className="empty-panel"><span className="material-symbols-outlined" aria-hidden>inventory_2</span>{language==='am'?'የክምችት ማስጠንቀቂያ የለም':language==='om'?'Akeekkachiisni kuusaa hin jiru':'No stock alerts'}</div>:slowProducts.map((p,i)=><div className="stock-row" key={i}><strong>{p.name}</strong><span>{p.stock} / {p.threshold} {p.uom||t('units')}</span></div>)}
 <div hidden={!canOpen(user,'products') || !changeRequests.length} className="pt-4">
 <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-4 items-center justify-between mb-2">
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest">{t('changeRequests')}</p>
                    <div className="relative w-full sm:w-auto min-w-[200px]">
                      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">search</span>
                      <input
                        type="text"
                        placeholder={t('searchRequests')}
                        value={requestSearch}
                        onChange={(e) => setRequestSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold focus:outline-none focus:border-primary transition-all"
                      />
                    </div>
                  </div>

                  {changeRequests.filter(req => {
                    const search = requestSearch.toLowerCase();
                    const productName = (req.request_type === 'New Product' ? req.new_value : (productMenu.find(p => p.id === req.product_id)?.name || '')).toLowerCase();
                    const amharicName = (productMenu.find(p => p.id === req.product_id)?.name_am || '').toLowerCase();
                    const oromoName = (productMenu.find(p => p.id === req.product_id)?.name_om || '').toLowerCase();
                    return productName.includes(search) || amharicName.includes(search) || oromoName.includes(search) || req.request_type.toLowerCase().includes(search);
                  }).length === 0 ? (
                    <p className="text-sm font-bold text-slate-400 italic">{requestSearch ? t('noResults') : t('noPendingRequests')}</p>
                  ) : (
                    <div className="space-y-4">
                      {changeRequests
                        .filter(req => {
                          const search = requestSearch.toLowerCase();
                          const productName = (req.request_type === 'New Product' ? req.new_value : (productMenu.find(p => p.id === req.product_id)?.name || '')).toLowerCase();
                          const amharicName = (productMenu.find(p => p.id === req.product_id)?.name_am || '').toLowerCase();
                          const oromoName = (productMenu.find(p => p.id === req.product_id)?.name_om || '').toLowerCase();
                          return productName.includes(search) || amharicName.includes(search) || oromoName.includes(search) || req.request_type.toLowerCase().includes(search);
                        })
                        .slice(0, requestSearch ? 10 : 3)
                        .map((req: any) => (
                      <div key={req.id} className="p-5 rounded-[2rem] bg-indigo-50/50 dark:bg-indigo-500/5 border border-indigo-100 dark:border-indigo-900/20">
                         <div className="flex justify-between items-start mb-3">
                           <div>
                            <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider">
                              {req.request_type}
                            </span>
                            <h4 className="font-extrabold text-slate-800 dark:text-slate-200">
                              {req.request_type === 'New Product' ? req.new_value : (productMenu.find(p => p.id === req.product_id)?.name || 'Unknown')}
                            </h4>
                           </div>
                           <span className="text-[9px] font-bold text-slate-400">{new Date(req.created_at).toLocaleDateString()}</span>
                         </div>

                         {req.request_type === 'Price Change' && (
                           <div className="flex items-center gap-4 mb-4 bg-white/50 dark:bg-slate-900/50 p-3 rounded-xl">
                              <div className="text-center flex-1">
                                <p className="text-[8px] font-bold text-slate-400 uppercase">{t('old')}</p>
                                <p className="font-black text-slate-500 line-through">{t('etb')} {req.old_value}</p>
                              </div>
                              <span className="material-symbols-outlined text-slate-300">double_arrow</span>
                              <div className="text-center flex-1">
                                <p className="text-[8px] font-bold text-primary uppercase">{t('new')}</p>
                                <p className="font-black text-primary">{t('etb')} {req.new_value}</p>
                              </div>
                           </div>
                         )}

                         <div className="flex gap-2">
                            <button
                              onClick={() => handleApproveRequest(req)}
                              className="flex-1 px-4 py-2.5 rounded-xl bg-indigo-500 text-white font-bold text-xs hover:bg-indigo-600 transition-colors shadow-md shadow-indigo-500/10"
                            >
                              {t('approve')}
                            </button>
                            <button
                              onClick={() => handleRejectRequest(req)}
                              className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-xs text-slate-500 hover:text-red-500 transition-colors"
                            >
                              {t('decline')}
                            </button>
                         </div>
                      </div>
                    ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Audit Report Section */}
        {canOpen(user,'financials') && <div className="animate-in fade-in duration-700 delay-300">
           <div className="periods">
              {(['day', 'week', 'month', 'year'] as const).map(p => (
                <button
                  key={p}
                  onClick={() => setAuditPeriod(p)}
                  className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                    auditPeriod === p
                    ? 'bg-white dark:bg-slate-700 text-primary shadow-sm scale-105'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  {t(p) || p}
                </button>
              ))}
            </div>
           <AuditReport
             sales={auditSales}
             production={auditProduction}
             expenses={auditExpenses}
             waste={auditWaste}
             productMenu={productMenu}
             period={auditPeriod}
             staffMap={staffMap}
             isLocked={auditPeriod === 'day' ? isLocked : undefined}
             lockTime={auditPeriod === 'day' ? lockTime : undefined}
             lockedBy={auditPeriod === 'day' && isLocked ? (staffMap[realtimeLocks?.find((l: any) => l.date === businessDate())?.locked_by] || null) : null}
             onDeleteSale={user?.role === 'Owner' ? handleDeleteSale : undefined}
             onDeleteProduction={user?.role === 'Owner' ? handleDeleteProduction : undefined}
           />
        </div>}
      </main>
    </div>
  );
};
