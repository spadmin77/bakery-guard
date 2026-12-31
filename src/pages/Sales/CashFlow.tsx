import { can } from "../../lib/permissions";
import {ProductPhoto} from '../../components/ProductPhoto'
import {PageHeader} from '../../components/PageHeader'
import { EmptyState, ListRow } from '../../components/ui/List';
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
  const sells = can(user,'sales.record');
  const reverses = can(user,'sales.reverse');

  const handleReverse = async (id: string) => {
    if (!window.confirm(t('deleteThisSale') + '?')) return;
    try {
      await storage.rpc('reverse_sale', { sale_id: id });
    } catch (e: any) {
      alert(e.message || t('syncError'));
    }
  };

  const handleSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sells || isLocked || !selectedProduct || !Number.isInteger(Number(saleQty)) || Number(saleQty)<1) return;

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
              <h2>{t('selectItemRecordSale')}</h2>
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
                  <EmptyState icon="inventory_2">{searchQuery ? t('noResults') : t('noAvailableStock')}</EmptyState>
                );
              }

              return (
                <div className="picker-grid">
                  {filteredProducts.map(p => {
                    const isActive = selectedProduct === p.id;
                    const currentTotal = isActive && saleQty ? parseInt(saleQty) * p.unit_price : 0;
                    const name = productMenuMap[p.product_type]
                      ? getProductName(productMenuMap[p.product_type], language)
                      : p.product_type;
                    const units = Number(saleQty) || 0;
                    const hasEnoughStock = isActive && saleQty ? parseInt(saleQty) <= p.qty : true;

                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          if (sells && !isLocked && !isActive) {
                            vibrateShort();
                            setSelectedProduct(p.id);
                            setSaleQty('');
                          }
                        }}
                        tabIndex={isActive?-1:0} onKeyDown={e=>{if(!isActive && (e.key==='Enter'||e.key===' ')){e.preventDefault();e.currentTarget.click()}}}
 className={isActive ? 'product-picker selected' : 'product-picker glass'}
                      >
                        {!isActive&&<ProductPhoto product={productMenuMap[p.product_type]}/>}
{/* Info vs Input */}
                        {!isActive ? (
                          <div className="picker-info">
                            <h3>{name}</h3>
                            <p><span>{t('etb')} {p.unit_price}</span><span>{p.qty} {t('left')}</span></p>
                          </div>
                        ) : (
                          <div className="picker-form" onClick={(e) => e.stopPropagation()}>
                            <div className="picker-title">
                              <div>
                                <h3>{name}</h3>
                                <p>{t('etb')} {p.unit_price} · {p.qty} {t('available')}</p>
                              </div>
                              <button
                                type="button"
                                className="icon-button"
                                aria-label={t('cancel')}
                                onClick={() => { setSelectedProduct(''); setSaleQty(''); }}
                              >
                                <span className="material-symbols-outlined" aria-hidden>close</span>
                              </button>
                            </div>
                            <div className="stepper">
                              <button type="button" aria-label={t('qty') + ' −1'} disabled={units <= 1} onClick={() => setSaleQty(String(units - 1))}>−</button>
                              <input
                                autoFocus
                                type="number"
                                aria-label={t("qty")} min={1} step={1} inputMode="numeric"
                                value={saleQty}
                                onChange={(e) => {
                                  if (e.target.value.length <= 4) setSaleQty(e.target.value);
                                }}
                                placeholder="0"
                              />
                              <button type="button" aria-label={t('qty') + ' +1'} disabled={units >= p.qty} onClick={() => setSaleQty(String(Math.floor(units) + 1))}>+</button>
                            </div>
                            <div className="picker-total">
                              <span>{t('totalAmount')}</span>
                              <strong>{t('etb')} {currentTotal.toLocaleString()}</strong>
                            </div>
                            <button
                              type="button"
                              className="action"
                              onClick={handleSale}
                              disabled={!Number.isInteger(Number(saleQty)) || Number(saleQty) <= 0 || !hasEnoughStock || loading}
                            >
                              {hasEnoughStock ? (
                                <><span className="material-symbols-outlined" aria-hidden>check_circle</span>{t('sell')}</>
                              ) : t('insufficientStock')}
                            </button>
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
        {can(user,'sales.history') && (
          <section className="panel">
            <div className="section-head"><h2>{t('historyLog')} <small>{t('today')}</small></h2></div>
            {salesRecords.length === 0 ? (
              <EmptyState icon="receipt_long">{t('noSalesRecordedToday')}</EmptyState>
            ) : (
              <div className="list">
                {[...salesRecords].sort((a,b) => new Date(b.created_at || b.date).getTime() - new Date(a.created_at || a.date).getTime()).map(sale => (
                  <ListRow
                    key={sale.id}
                    title={sale.product_type}
                    meta={<>
                      <p>{sale.qty} {t('units')} × {t('etb')} {sale.unit_price}</p>
                      <p>Sold by: {sale.seller_name || (sale.sold_by === user?.id ? user?.name : t('staff'))}</p>
                    </>}
                    value={<>{t('etb')} {sale.total.toLocaleString()}</>}
                  >
                    {reverses && !sale.order_id && !sale.queued && !isLocked && (
                      <button type="button" className="icon-button danger" title={t('deleteThisSale')} aria-label={t('deleteThisSale') + ' ' + sale.product_type} onClick={() => handleReverse(sale.id)}>
                        <span className="material-symbols-outlined" aria-hidden>undo</span>
                      </button>
                    )}
                  </ListRow>
                ))}
              </div>
            )}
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
