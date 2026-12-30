import { managesOperations } from "../../types";
import {ProductPhoto} from '../../components/ProductPhoto'
import {PageHeader} from '../../components/PageHeader'
import {businessDate} from '../../lib/business'
import React, { useState, useEffect } from 'react';
import { vibrateConfirm, vibrateShort } from '../../lib/haptics';
import { useAuth } from '../../context/AuthContext';
import { storage } from '../../lib/storage';
import { useLanguage } from '../../hooks/useLanguage';
import { useRealtime } from '../../hooks/useRealtime';
import { ReceiptModal } from '../../components/ui/ReceiptModal';
import { getProductName, aggregateProduction } from '../../lib/productUtils';
import type { LocalizedProduct } from '../../lib/productUtils';

export const CashFlow: React.FC = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [confirmedProducts, setConfirmedProducts] = useState<any[]>([]);
  const [salesRecords, setSalesRecords] = useState<any[]>([]);
  const [isLocked, setIsLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [productMenuMap, setProductMenuMap] = useState<Record<string, LocalizedProduct>>({});
  const [searchQuery, setSearchQuery] = useState('');

  // Realtime hooks
  const realtimeConfirmed = useRealtime<any[]>('confirmed_production');
  const realtimeSales = useRealtime<any[]>('sales_records');
  const realtimeLocks = useRealtime<any[]>('day_locks');
  const realtimeMenu = useRealtime<any[]>('product_menu');

  useEffect(() => {
    if (realtimeConfirmed !== undefined && realtimeSales !== undefined && realtimeLocks !== undefined) {
      const today = businessDate();
      setIsLocked(realtimeLocks.some((l: any) => l.date === today));

      const aggregated = aggregateProduction(realtimeConfirmed || []);
      setConfirmedProducts(aggregated.filter((p: any) => p.qty > 0));
      setSalesRecords(realtimeSales.filter((sale:any)=>sale.date===today));
      setLoading(false);
    }
  }, [realtimeConfirmed, realtimeSales, realtimeLocks]);

  // Build product_type -> LocalizedProduct map from menu
  useEffect(() => {
    if (realtimeMenu) {
      const map: Record<string, LocalizedProduct> = {};
      (realtimeMenu as any[]).forEach((p: any) => {
        map[p.name] = {
          id: p.id,
          name: p.name, photo:p.photo,
          name_am: p.name_am ?? null,
          name_om: p.name_om ?? null,
          base_unit_price: p.base_unit_price ?? 0,
          status: p.status || 'Confirmed'
        };
      });
      setProductMenuMap(map);
    }
  }, [realtimeMenu]);

  const [selectedProduct, setSelectedProduct] = useState('');
  const [saleQty, setSaleQty] = useState('');
  const [activeReceipt, setActiveReceipt] = useState<any>(null);
  const canManage = managesOperations(user?.role);

  const handleSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked || !selectedProduct || !Number.isInteger(Number(saleQty)) || Number(saleQty)<1) return;

    const product = confirmedProducts.find(p => p.id === selectedProduct);
    if (!product || product.qty < parseInt(saleQty)) {
      alert(t('insufficientStock'));
      return;
    }

    vibrateConfirm();
    try {
      const newSale=await storage.stock({product:product.product_type,units:Number(saleQty),expected_price:product.unit_price,category_name:null,note:null,business_day:businessDate()})
      // 3. SHOW RECEIPT
      if(!newSale.queued) setActiveReceipt({ ...newSale, type: 'sale' });

      setSelectedProduct('');
      setSaleQty('');
    } catch (e: any) {
      console.error('Sale failed:', e);
      alert(e.message || t('syncError'));
    }
  };

  if (loading) return null;


  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen pb-24 font-manrope">
      {/* Header */}
      <PageHeader title={t('pointOfSale')}></PageHeader>

      <main className="w-full max-w-7xl mx-auto px-4 md:px-8 space-y-8">
        <div className="grid grid-cols-1 gap-8">

          {/* Product Grid */}
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <h2 className="text-lg font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">shopping_cart_checkout</span> {t('selectItemRecordSale')}
              </h2>
              <div className="relative w-full sm:w-80 group">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors">search</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label={t('searchProducts')} placeholder={t('searchProducts')}
                  className="w-full pl-12 pr-4 py-3 rounded-2xl glass border-2 border-transparent focus:border-primary/30 focus:outline-none font-bold text-slate-900 dark:text-slate-100 transition-all premium-shadow"
                />
              </div>
            </div>
            {(() => {
              const filteredProducts = confirmedProducts.filter(p => {
                const name = productMenuMap[p.product_type]
                  ? getProductName(productMenuMap[p.product_type], language).toLowerCase()
                  : p.product_type.toLowerCase();
                return name.includes(searchQuery.toLowerCase());
              });

              if (filteredProducts.length === 0) {
                return (
                  <div className="glass rounded-3xl p-10 border-2 border-dashed border-slate-200 dark:border-slate-800 text-center opacity-50 premium-shadow">
                    <span className="material-symbols-outlined text-6xl text-slate-300 dark:text-slate-700 mb-4 block">inventory_2</span>
                    <p className="font-bold italic text-slate-500">{searchQuery ? t('noStock') : t('noAvailableStock')}</p>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredProducts.map(p => {
                    const isActive = selectedProduct === p.id;
                    const currentTotal = isActive && saleQty ? parseInt(saleQty) * p.unit_price : 0;
                    const hasEnoughStock = isActive && saleQty ? parseInt(saleQty) <= p.qty : true;

                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          if (!isLocked && !isActive) {
                            vibrateShort();
                            setSelectedProduct(p.id);
                            setSaleQty('');
                          }
                        }}
                        tabIndex={isActive?-1:0} onKeyDown={e=>{if(!isActive && (e.key==='Enter'||e.key===' ')){e.preventDefault();e.currentTarget.click()}}}
 className={`product-picker relative overflow-hidden p-6 rounded-[2rem] border-2 transition-all cursor-pointer group premium-shadow ${
                          isActive
                            ? 'bg-primary border-primary shadow-lg shadow-primary/20 text-white flex flex-col gap-4'
                            : 'glass border-transparent hover:border-primary/30 text-slate-900 dark:text-slate-100 flex items-center gap-4'
                        }`}
                      >
                        {!isActive&&<ProductPhoto product={productMenuMap[p.product_type]}/>}
{/* Info vs Input */}
                        {!isActive ? (
                          <div className="flex-1 overflow-hidden">
                            <h3 className="font-extrabold tracking-tight text-base truncate leading-tight mb-1">
                              {productMenuMap[p.product_type]
                                ? getProductName(productMenuMap[p.product_type], language)
                                : p.product_type}
                            </h3>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{t('etb')} {p.unit_price}</span>
                              <span className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600">
                                {p.qty} {t('left')}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="flex-1 flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
                            <div className="space-y-3">
                               <div className="flex items-center justify-between">
                                 <h3 className="font-extrabold tracking-tight text-white/90 text-[10px] uppercase tracking-wider">{t('saleQuantity')}</h3>
                                 <span className="text-[10px] font-black bg-white/20 px-2 py-0.5 rounded-full">{p.qty} {t('available')}</span>
                               </div>
                               <input
                                autoFocus
                                type="number"
                                aria-label={t("qty")} min={1} step={1} inputMode="numeric"
                                value={saleQty}
                                onChange={(e) => {
                                  if (e.target.value.length <= 4) setSaleQty(e.target.value);
                                }}
                                placeholder="0"
                                className="w-full bg-white/10 border-2 border-white/20 rounded-xl px-4 py-2 text-2xl font-black text-white placeholder:text-white/30 focus:outline-none focus:border-white/50"
                              />
                              <div className="flex justify-between items-center px-1">
                                 <span className="text-[10px] font-bold uppercase tracking-widest text-white/70">{t('totalAmount')}</span>
                                 <span className="text-sm font-black">{t('etb')} {currentTotal.toLocaleString()}</span>
                              </div>
                            </div>

                            <div className="flex gap-2">
                               <button
                                onClick={handleSale}
                                disabled={!Number.isInteger(Number(saleQty)) || Number(saleQty) <= 0 || !hasEnoughStock || loading}
                                className="flex-1 bg-white text-primary font-bold py-3 px-4 rounded-xl shadow-lg transition-all active:scale-95 disabled:opacity-50 disabled:scale-100 flex items-center justify-center gap-2"
                              >
                                {!hasEnoughStock ? (
                                  <span className="text-xs uppercase whitespace-nowrap">{t('tooMuch')}!</span>
                                ) : (
                                  <>
                                    <span className="material-symbols-outlined text-[20px]">check_circle</span>
                                    {t('sell')}
                                  </>
                                )}
                              </button>
                              <button
                                onClick={(e) => { e.stopPropagation(); setSelectedProduct(''); setSaleQty(''); }}
                                className="w-12 h-12 flex items-center justify-center rounded-xl bg-white/20 text-white hover:bg-white/30 transition-colors"
                              >
                                <span className="material-symbols-outlined text-[20px]">close</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>

        {/* History Section for Owner */}
        {canManage && (
          <div className="pt-8 border-t border-slate-200 dark:border-slate-800/50">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
                <h2 className="text-sm font-black text-slate-500 uppercase tracking-[0.2em]">{t('historyLog')}</h2>
                <span className="text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-1 rounded-md">{t('today')}</span>
              </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {salesRecords.length === 0 ? (
                <div className="col-span-full p-8 text-center text-slate-500 font-medium glass rounded-2xl border-dashed">
                  {t('noSalesRecordedToday')}
                </div>
              ) : (
                [...salesRecords].sort((a,b) => new Date(b.created_at || b.date).getTime() - new Date(a.created_at || a.date).getTime()).map(sale => (
                  <div key={sale.id} className="glass p-5 rounded-2xl premium-shadow flex justify-between items-center group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{sale.product_type}</h4>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1">{sale.qty} {t('stock')} • {t('etb')} {sale.unit_price}/ea</p>
                      <p className="text-[9px] text-slate-400 mt-1 opacity-70">Sold by: {sale.seller_name || (sale.sold_by === user?.id ? user.name : t('staff'))}</p>
                    </div>
                    <div className="font-black text-green-500 text-lg">
                      +{t('etb')} {sale.total.toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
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
