import { managesOperations } from "../../types";
import {displayDate} from '../../lib/business'
import {PageHeader} from '../../components/PageHeader'
import { EmptyState, Tag } from '../../components/ui/List';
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
        <div className="ready-note" role="status">
          <span className="material-symbols-outlined" aria-hidden>notifications_active</span>
          <div>
            <strong>{readyOrdersCount} {t('ordersReadyAlert')}</strong>
            <p>{t('pickupPrompt')}</p>
          </div>
        </div>
      )}

      <main className="w-full max-w-7xl mx-auto px-4 md:px-8 space-y-8">

        {isAdding && user?.role !== 'Baker' && (
          <form onSubmit={handleAddOrder} className="glass rounded-3xl p-6 md:p-8 premium-shadow animate-slide-up sm:animate-zoom-in border-t-4 border-t-primary space-y-5">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mb-6">{t('createNewOrder')}</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2 relative">
                <label htmlFor="pendingorders-customerName" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('customer')}</label>
                <input id="pendingorders-customerName"
                  type="text"
                  placeholder={t('customer')}
                  value={customerName}
                  maxLength={200}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                  required
                />
              </div>

              <div className="space-y-2 relative">
                <label htmlFor="pendingorders-customerPhone" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('phone')}</label>
                <input id="pendingorders-customerPhone"
                  type="tel"
                  placeholder={t('phone')}
                  value={customerPhone}
                  maxLength={50}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="flex gap-3 items-end">
                <div className="flex-[2] space-y-2 relative">
                  <label htmlFor="pendingorders-selectedProductId" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('product')}</label>
                  <select id="pendingorders-selectedProductId"
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                    required
                  >
                    <option value="">{t('selectProduct')}</option>
                    {productMenu.map(p => (
                      <option key={p.id} value={p.id}>{getProductName(p, language)}</option>
                    ))}
                  </select>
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
                <label htmlFor="pendingorders-deliveryDate" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('deliveryDate')}</label>
                <input id="pendingorders-deliveryDate"
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2 relative">
                <label htmlFor="pendingorders-advancePayment" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('advancePayment')}</label>
                <input id="pendingorders-advancePayment"
                  type="number"
                  placeholder="0"
                  value={advancePayment}
                  onChange={(e) => setAdvancePayment(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                />
              </div>

              <div className="space-y-2 relative">
                <label htmlFor="pendingorders-additionalNote" className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('additionalNote')}</label>
                <input id="pendingorders-additionalNote"
                  type="text"
                  placeholder={t('additionalNote')}
                  value={additionalNote}
                  maxLength={2000}
                  onChange={(e) => setAdditionalNote(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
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
              className="action"
            >
              {isLocked ? t('dayLocked') : t('confirmOrder')}
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {allOrderView.map(order => (
            <div
              key={order.id}
              className={'glass order-card' + (order.status === 'Completed' ? ' done' : '')}
            >
              <div className="order-head">
                <div>
                  <h3>{order.customer_name}</h3>
                  <p className="hint">
                    {order.created_at ? new Date(order.created_at).toLocaleString((language === 'am' || language === 'om') ? undefined : 'en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : (order.date || '')}
                  </p>
                </div>
                {order.status === 'Pending Approval' ? <Tag tone="warn">{t('waitingApproval')}</Tag>
                  : order.status === 'Received' ? <Tag>{t('awaitingProduction')}</Tag>
                  : order.status === 'In Progress' ? <Tag tone="warn">{t('productionInProgress')}</Tag>
                  : order.status === 'Ready' ? <Tag tone="good">{t('ready')}</Tag>
                  : order.status === 'Completed' ? <Tag tone="good">{t('completed')}</Tag> : null}
              </div>

              <div className="order-body">
                <p className="order-item">
                  {getProductName(productMenu.find(p => p.name === order.product_type || p.id === order.product_type) || { name: order.product_type, name_am: order.product_type, name_om: order.product_type } as any, language)} <span>× {order.qty}</span>
                </p>
                {order.delivery_date && (
                  <p className="order-date">
                    <span className="material-symbols-outlined" aria-hidden>event</span>
                    {t('deliveryLabel')} {displayDate(order.delivery_date)}
                  </p>
                )}
                {order.additional_note && (
                  <p className="order-note"><small>{t('additionalNote')}</small>{order.additional_note}</p>
                )}
                {order.total_price !== undefined && (
                  <dl>
                    <div><dt>{t('total')}</dt><dd>{t('etb')} {order.total_price.toLocaleString()}</dd></div>
                    {order.advance_payment || order.status==='Completed' ? (
                      <div><dt>{t('paid')}</dt><dd>{t('etb')} {(order.status==='Completed'?order.total_price:order.advance_payment).toLocaleString()}</dd></div>
                    ) : null}
                    {order.remaining_balance ? (
                      <div className="due"><dt>{t('due')}</dt><dd>{t('etb')} {order.remaining_balance.toLocaleString()}</dd></div>
                    ) : null}
                  </dl>
                )}
              </div>

              {order.status === 'Received' && (user?.role === 'Baker' || managesOperations(user?.role)) && (
                <button type="button" className="action" onClick={() => handleStatusChange(order.id, order.status)}>
                  {t('startProduction')}
                </button>
              )}
              {order.status === 'In Progress' && (user?.role === 'Baker' || managesOperations(user?.role)) && (
                <button type="button" className="action" onClick={() => handleStatusChange(order.id, order.status)}>
                  {t('markReady')}
                </button>
              )}
              {order.status === 'Ready' && (user?.role === 'Salesperson' || managesOperations(user?.role)) && (
                <button type="button" className="action" disabled={isLocked} onClick={() => handleStatusChange(order.id, order.status)}>
                  {isLocked ? t('dayLocked') : t('completeOrder')}
                </button>
              )}
            </div>
          ))}

          {allOrderView.length === 0 && (
            <EmptyState icon="receipt_long">{t('noActiveOrders')}</EmptyState>
          )}
        </div>
      </main>
    </div>
  );
};
