import { managesOperations } from "../../types";
import {displayDate} from '../../lib/business'
import {PageHeader} from '../../components/PageHeader'
import {businessDate} from '../../lib/business'
import React, { useState, useEffect } from 'react';
import { storage } from '../../lib/storage';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../hooks/useLanguage';
import { vibrateShort, vibrateConfirm } from '../../lib/haptics';
import { useRealtime } from '../../hooks/useRealtime';
import { getProductName } from '../../lib/productUtils';
import type { LocalizedProduct } from '../../lib/productUtils';

export const PendingOrders: React.FC = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [orders, setOrders] = useState<any[]>([]);
  const [productMenu, setProductMenu] = useState<LocalizedProduct[]>([]);
  const [isLocked, setIsLocked] = useState(false);
  const [loading, setLoading] = useState(true);

  // Realtime hooks
  const realtimeOrders = useRealtime<any[]>('pending_orders');
  const realtimeMenu = useRealtime<any[]>('product_menu');
  const realtimeLocks = useRealtime<any[]>('day_locks');

  useEffect(() => {
    if (realtimeOrders !== undefined && realtimeMenu !== undefined && realtimeLocks !== undefined) {
      const today = businessDate();
      setIsLocked((realtimeLocks || []).some((l: any) => l.date === today));

      setOrders(realtimeOrders || []);
      const mappedMenu = (realtimeMenu || []).map((p: any) => ({
        id: p.id,
        name: p.name,
        name_am: p.name_am ?? null,
        name_om: p.name_om ?? null,
        base_unit_price: p.base_unit_price ?? p.base_price ?? 0,
        status: p.status || 'Confirmed'
      })) as LocalizedProduct[];
      setProductMenu(mappedMenu);
      setLoading(false);
    }
  }, [realtimeOrders, realtimeMenu, realtimeLocks]);

  const [isAdding, setIsAdding] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [qty, setQty] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [advancePayment, setAdvancePayment] = useState('');
  const [additionalNote, setAdditionalNote] = useState('');
  const canManage = managesOperations(user?.role);


  const handleAddOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const menuItem = productMenu.find(p => p.id === selectedProductId);
    if (!customerName || !menuItem || !qty || !deliveryDate) return;

    try {
      vibrateConfirm();
      const totalPrice = parseInt(qty) * menuItem.base_unit_price;
      const advance = advancePayment ? Number(advancePayment) : 0;
      if(!Number.isFinite(advance) || advance<0 || advance>Number(totalPrice.toFixed(2)))throw Error('Invalid advance')
      const remaining = Number((totalPrice - advance).toFixed(2));

      const newOrder = {
        id: crypto.randomUUID(),
        customer_name: customerName,
        customer_phone: customerPhone,
        product_type: menuItem.name,
        qty: parseInt(qty),
        unit_price: menuItem.base_unit_price,
        total_price: totalPrice,
        advance_payment: advance,
        remaining_balance: remaining,
        additional_note: additionalNote,
        delivery_date: deliveryDate,
        status: 'Received',
        created_by: user?.id,
        created_at: new Date().toISOString()
      };

      // ATOMIC SYNC: Use .add() instead of .set() to avoid pushing old invalid entries
      await storage.add('pending_orders', newOrder);

      // Reset form
      setCustomerName('');
      setCustomerPhone('');
      setSelectedProductId('');
      setQty('');
      setDeliveryDate('');
      setAdvancePayment('');
      setAdditionalNote('');
      setIsAdding(false);
    } catch (e) {
      console.error('Add order failed:', e);
      alert(t('networkErrorOrders'));
    }
  };

  const handleStatusChange = async (orderId: string, currentStatus: string) => {
    try {
      vibrateConfirm();
      if(currentStatus==='Ready' && !window.confirm('Confirm the remaining balance has been collected?')) return
      await storage.rpc('advance_order',{order_key:orderId,previous:currentStatus,business_day:businessDate()})
    } catch (e) {
      console.error('Status change failed:', e);
      alert(t('networkErrorStatus'));
    }
  };

  if (loading) return null;

  const activeOrders = orders.filter(o => o.status !== 'Completed');
  const readyOrdersCount = orders.filter(o => o.status === 'Ready').length;
  // For the owner, let's just show all true orders (including completed). Do not merge direct sales to avoid confusion.
  const allOrderView = (canManage ? [...orders] : activeOrders).sort((a, b) => {
    const aDate = new Date(a.created_at || a.date).getTime();
    const bDate = new Date(b.created_at || b.date).getTime();
    return bDate - aDate;
  });

  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen pb-24 font-manrope">
      {/* Header */}
      <PageHeader title={t('orders')}>{user?.role!=='Baker'&&<button className='action' onClick={()=>{vibrateShort();setIsAdding(!isAdding)}}><span className='material-symbols-outlined' aria-hidden>{isAdding?'close':'add'}</span>{isAdding?t('cancel'):t('newOrder')}</button>}</PageHeader>

      {/* Ready Alert for Sales/Owner */}
      {(user?.role === 'Salesperson' || managesOperations(user?.role)) && readyOrdersCount > 0 && (
        <div className="mx-4 md:mx-8 mb-6 p-4 bg-green-500 text-white rounded-2xl shadow-lg shadow-green-500/20 flex items-center justify-between animate-bounce-subtle">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <span className="material-symbols-outlined">notifications_active</span>
            </div>
            <div>
              <p className="font-extrabold text-sm">{readyOrdersCount} {t('ordersReadyAlert')}</p>
              <p className="text-[10px] opacity-90 font-bold uppercase tracking-wider">{t('pickupPrompt')}</p>
            </div>
          </div>
          <span className="material-symbols-outlined opacity-50">arrow_forward_ios</span>
        </div>
      )}

      <main className="w-full max-w-7xl mx-auto px-4 md:px-8 space-y-8">

        {isAdding && user?.role !== 'Baker' && (
          <form onSubmit={handleAddOrder} className="glass rounded-3xl p-6 md:p-8 premium-shadow animate-slide-up sm:animate-zoom-in border-t-4 border-t-primary space-y-5">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mb-6">{t('createNewOrder')}</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2 relative">
                <span className="material-symbols-outlined absolute left-4 top-10 text-slate-400">person</span>
                <label htmlFor="pendingorders-customerName" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('customer')}</label>
                <input id="pendingorders-customerName"
                  type="text"
                  placeholder={t('customer')}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                  required
                />
              </div>

              <div className="space-y-2 relative">
                <span className="material-symbols-outlined absolute left-4 top-10 text-slate-400">phone</span>
                <label htmlFor="pendingorders-customerPhone" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('phone')}</label>
                <input id="pendingorders-customerPhone"
                  type="tel"
                  placeholder={t('phone')}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="flex gap-3 space-y-2 md:space-y-0 items-end">
                <div className="flex-[2] space-y-2 relative">
                  <label htmlFor="pendingorders-selectedProductId" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('product')}</label>
                  <select id="pendingorders-selectedProductId"
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors appearance-none"
                    required
                  >
                    <option value="">{t('selectProduct')}</option>
                    {productMenu.map(p => (
                      <option key={p.id} value={p.id}>{getProductName(p, language)}</option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined absolute right-4 top-10 text-slate-400 pointer-events-none">arrow_drop_down</span>
                </div>
                <div className="flex-1 space-y-2">
                  <label htmlFor="pendingorders-qty" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('qty')}</label>
                  <input id="pendingorders-qty"
                    type="number"
                    placeholder="0"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors text-center"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2 relative">
                <span className="material-symbols-outlined absolute left-4 top-10 text-slate-400">event</span>
                <label htmlFor="pendingorders-deliveryDate" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('deliveryDate')}</label>
                <input id="pendingorders-deliveryDate"
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2 relative">
                <span className="material-symbols-outlined absolute left-4 top-10 text-slate-400">payments</span>
                <label htmlFor="pendingorders-advancePayment" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('advancePayment')}</label>
                <input id="pendingorders-advancePayment"
                  type="number"
                  placeholder="0"
                  value={advancePayment}
                  onChange={(e) => setAdvancePayment(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                />
              </div>

              <div className="space-y-2 relative">
                <span className="material-symbols-outlined absolute left-4 top-10 text-slate-400">notes</span>
                <label htmlFor="pendingorders-additionalNote" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('additionalNote')}</label>
                <input id="pendingorders-additionalNote"
                  type="text"
                  placeholder={t('additionalNote')}
                  value={additionalNote}
                  onChange={(e) => setAdditionalNote(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                />
              </div>
            </div>

            {(selectedProductId && qty) && (
              <div className="p-4 bg-primary/5 rounded-2xl border-2 border-dashed border-primary/20 flex flex-col gap-2 animate-in fade-in zoom-in duration-300">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-black uppercase tracking-widest text-slate-500">{t('totalAmount')}</span>
                  <span className="text-lg font-black text-primary">
                    {t('etb')} {(parseInt(qty) * (productMenu.find(p => p.id === selectedProductId)?.base_unit_price || 0)).toLocaleString()}
                  </span>
                </div>
                {advancePayment && parseInt(advancePayment) > 0 && (
                  <div className="flex justify-between items-center pt-2 border-t border-primary/10">
                    <span className="text-xs font-black uppercase tracking-widest text-slate-500">{t('remainingBalance')}</span>
                    <span className="text-lg font-black text-amber-600">
                      {t('etb')} {Math.max(0, (parseInt(qty) * (productMenu.find(p => p.id === selectedProductId)?.base_unit_price || 0)) - parseInt(advancePayment)).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isLocked}
              className={`w-full md:w-auto mt-4 px-8 py-4 rounded-xl font-bold shadow-lg transition-all focus:outline-none active:scale-95 ${
                isLocked ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 shadow-none cursor-not-allowed' : 'bg-primary text-white shadow-primary/20 hover:opacity-90'
              }`}
            >
              {isLocked ? t('dayLocked') : t('confirmOrder')}
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {allOrderView.map(order => (
            <div
              key={order.id}
              className={`glass rounded-3xl p-6 md:p-8 premium-shadow flex flex-col justify-between transition-all ${
                order.type === 'direct' ? 'bg-blue-50/50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-900/30' : ''
              } ${order.status === 'Completed' ? 'opacity-70 grayscale-[0.3]' : ''}`}
            >
              <div className="flex justify-between items-start mb-6 border-b border-slate-100 dark:border-slate-800/50 pb-4">
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">{order.customer_name}</h3>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">
                  {order.created_at ? new Date(order.created_at).toLocaleString((language === 'am' || language === 'om') ? undefined : 'en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : (order.date || '')}
                </span>
              </div>

              <div className="mb-6 space-y-3">
                 <div>
                   <p className="font-extrabold text-lg text-slate-900 dark:text-slate-100">
                     {getProductName(productMenu.find(p => p.name === order.product_type || p.id === order.product_type) || { name: order.product_type, name_am: order.product_type, name_om: order.product_type } as any, language)} <span className="text-primary ml-1">x{order.qty}</span>
                   </p>
                   {order.total_price !== undefined && (
                     <div className="flex flex-wrap items-center gap-2 mt-1">
                       <span className="text-xs font-bold text-slate-500">{t('etb')} {order.total_price.toLocaleString()}</span>
                       {order.advance_payment || order.status==='Completed' ? (
                         <span className="text-[10px] bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400 px-2 py-0.5 rounded-full font-bold">
                           {t('paid')}: {t('etb')} {(order.status==='Completed'?order.total_price:order.advance_payment).toLocaleString()}
                         </span>
                       ) : null}
                       {order.remaining_balance ? (
                         <span className="text-[10px] bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 px-2 py-0.5 rounded-full font-bold">
                           {t('due')}: {t('etb')} {order.remaining_balance.toLocaleString()}
                         </span>
                       ) : null}
                     </div>
                   )}
                 </div>
                 {order.additional_note && (
                   <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-100 dark:border-slate-700">
                     <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('additionalNote')}</p>
                     <p className="text-sm font-medium text-slate-700 dark:text-slate-300 italic">"{order.additional_note}"</p>
                   </div>
                 )}
                 {order.delivery_date && (
                   <p className="text-xs font-bold text-amber-500 uppercase tracking-wider flex items-center gap-1 pt-1">
                     <span className="material-symbols-outlined text-[14px]">local_shipping</span>
                     {t('deliveryLabel')} {displayDate(order.delivery_date)}
                   </p>
                 )}
              </div>

              {order.status === 'Pending Approval' ? (
                <div className="bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 p-4 rounded-xl text-center font-extrabold text-sm border-2 border-amber-200 dark:border-amber-500/30">
                  {t('waitingApproval')}
                </div>
              ) : order.status === 'Received' ? (
                user?.role === 'Baker' || managesOperations(user?.role) ? (
                  <button
                    onClick={() => handleStatusChange(order.id, order.status)}
                    className="w-full py-4 rounded-xl border-none font-extrabold text-sm bg-primary text-white shadow-lg shadow-primary/20 hover:opacity-90 transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
                  >
                    {t('startProduction')} <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                  </button>
                ) : (
                  <div className="bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 p-4 rounded-xl text-center font-extrabold text-sm">
                    {t('awaitingProduction')}
                  </div>
                )
              ) : order.status === 'In Progress' ? (
                user?.role === 'Baker' || managesOperations(user?.role) ? (
                  <button
                    onClick={() => handleStatusChange(order.id, order.status)}
                    className="w-full py-4 rounded-xl border-none font-extrabold text-sm bg-amber-500 text-white shadow-lg shadow-amber-500/20 hover:opacity-90 transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
                  >
                     {t('markReady')} <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                  </button>
                ) : (
                  <div className="bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 p-4 rounded-xl text-center font-extrabold text-sm">
                     {t('productionInProgress')}
                  </div>
                )
              ) : order.status === 'Ready' ? (
                user?.role === 'Salesperson' || managesOperations(user?.role) ? (
                  <button
                    onClick={() => {
                      if (isLocked) return;
                      handleStatusChange(order.id, order.status);
                    }}
                    disabled={isLocked}
                    className={`w-full py-4 rounded-xl border-none font-extrabold text-sm shadow-lg transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer
                     ${isLocked ? 'bg-slate-200 text-slate-400 shadow-none' : 'bg-green-500 text-white shadow-green-500/20 hover:opacity-90'}
                    `}
                  >
                     {isLocked ? t('dayLocked') : t('completeOrder')} <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                  </button>
                ) : (
                  <div className="bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400 p-4 rounded-xl text-center font-extrabold text-sm">
                     {t('ready')}
                  </div>
                )
              ) : order.status === 'Completed' ? (
                <div className="flex items-center justify-center gap-2 text-green-500 font-extrabold text-sm uppercase tracking-widest p-4 rounded-xl border-2 border-green-500/20 bg-green-500/5">
                  <span className="material-symbols-outlined text-[20px]">check_circle</span> {t('completed')}
                </div>
              ) : null}
            </div>
          ))}

          {allOrderView.length === 0 && (
            <div className="col-span-full p-12 text-center text-slate-500 font-medium glass rounded-3xl border-dashed">
              <span className="material-symbols-outlined text-6xl text-slate-300 dark:text-slate-700 mb-4 block">receipt_long</span>
              <p className="font-extrabold text-xl">{t('noActiveOrders')}</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
