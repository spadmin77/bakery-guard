import {ProductPhoto} from '../../components/ProductPhoto'
import {PageHeader} from '../../components/PageHeader'
import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { storage } from '../../lib/storage';
import { vibrateShort, vibrateConfirm } from '../../lib/haptics';
import { useLanguage } from '../../hooks/useLanguage';
import { useRealtime } from '../../hooks/useRealtime';
import { LoadingScreen } from '../../components/ui/LoadingScreen';
import { useAuth } from '../../context/AuthContext';
import { getProductName } from '../../lib/productUtils';
import type { LocalizedProduct } from '../../lib/productUtils';
import type { TranslationContent } from '../../translations';

const categories = [
  { id: 'All', label: 'allCategories' },
  { id: 'Bread', label: 'categoryBread' },
  { id: 'Pastry & Cake', label: 'categoryPastry' },
  { id: 'Drinks', label: 'categoryDrink' },
  { id: 'Meals', label: 'categoryMeals' },
  { id: 'Snacks', label: 'categorySnacks' },
  { id: 'Cookies & Biscuits', label: 'categoryCookiesBiscuits' },
  { id: 'Other', label: 'categoryOther' }
];

export const Products: React.FC = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const location = useLocation();
  const [products, setProducts] = useState<LocalizedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');

  // Realtime hook
  const realtimeMenu = useRealtime<any[]>('product_menu');

  useEffect(() => {
    if (realtimeMenu !== undefined) {
      const migrated = (realtimeMenu || []).map((p: any) => ({
        id: p.id,
        name: p.name, photo:p.photo,
        name_am: p.name_am ?? null,
        name_om: p.name_om ?? null,
        base_unit_price: p.base_unit_price ?? p.base_price ?? 0,
        min_stock: p.min_stock ?? 0,
        uom: p.uom ?? null,
        category: p.category ?? 'Other',
        status: p.status || 'Confirmed'
      }));
      setProducts(migrated);
      setLoading(false);
    }
  }, [realtimeMenu]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editNameAm, setEditNameAm] = useState('');
  const [editNameOm, setEditNameOm] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editUom, setEditUom] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    if (location.search.includes('add=true')) {
      setIsAdding(true);
      window.history.replaceState({}, '', location.pathname);
    }
  }, [location.search, location.pathname]);
  const [newName, setNewName] = useState('');
  const [newNameAm, setNewNameAm] = useState('');
  const [newNameOm, setNewNameOm] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newMinStock, setNewMinStock] = useState('0');
  const [newUom, setNewUom] = useState('');
  const [newCategory, setNewCategory] = useState('Bread');

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName) return;
    if (user?.role === 'Owner' && !newPrice) return;

    try {
      vibrateConfirm();
      const product: LocalizedProduct = {
        id: crypto.randomUUID(),
        name: newName,
        name_am: newNameAm || null,
        name_om: newNameOm || null,
        base_unit_price: parseFloat(newPrice || '0'),
        min_stock: parseFloat(newMinStock),
        uom: newUom || null,
        category: newCategory || 'Other',
        status: user?.role === 'Owner' ? 'Confirmed' : 'Pending'
      };

      await storage.add('product_menu', product);
      setNewName('');
      setNewNameAm('');
      setNewNameOm('');
      setNewPrice('');
      setNewMinStock('0');
      setNewUom('');
      setNewCategory('Bread');
      setIsAdding(false);
    } catch (e: any) {
      console.error('Add product failed:', e);
      alert(e.message || t('syncError'));
    }
  };

  const handleUpdateProduct = async (id: string) => {
    if (user?.role !== 'Owner') return;
    try {
      vibrateConfirm();
      await storage.update('product_menu', id, {
        name: editName,
        name_am: editNameAm || null,
        name_om: editNameOm || null,
        base_unit_price: parseFloat(editPrice || '0'),
        uom: editUom || null,
        category: editCategory || 'Other'
      });
      setEditingId(null);
    } catch (e: any) {
      console.error('Update product failed:', e);
      alert(e.message || t('syncError'));
    }
  };

  const handleUpdateMinStock = async (id: string, minStock: string) => {
    if (!minStock || parseFloat(minStock) < 0) return;
    try {
      vibrateConfirm();
      await storage.update('product_menu', id, { min_stock: parseFloat(minStock) });
    } catch (e: any) {
      alert(e.message || t('syncError'));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('removeProductConfirm'))) return;
    try {
      vibrateShort();
      await storage.delete('product_menu', id);
    } catch (e: any) {
      console.error('Delete product failed:', e);
      alert(e.message || t('syncError'));
    }
  };

  const handleConfirmProduct = async (id: string) => {
    try {
      vibrateConfirm();
      await storage.update('product_menu', id, { status: 'Confirmed' });
    } catch (e: any) {
      console.error('Confirm product failed:', e);
      alert(e.message || t('syncError'));
    }
  };

  const canManage = user?.role === 'Owner';

  const filteredProducts = products.filter(p => {
    if (activeCategory !== 'All' && p.category !== activeCategory) return false;
    const search = searchTerm.toLowerCase();
    const localizedName = getProductName(p, language).toLowerCase();
    const englishName = p.name.toLowerCase();
    const amharicName = (p.name_am || '').toLowerCase();
    const oromoName = (p.name_om || '').toLowerCase();

    return localizedName.includes(search) ||
           englishName.includes(search) ||
           amharicName.includes(search) ||
           oromoName.includes(search);
  });

  if (loading) return <LoadingScreen />;

  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen pb-24 font-manrope">

      <PageHeader title={t('products')}>{user?.role==='Owner'&&<button className='action' onClick={()=>{vibrateShort();setIsAdding(!isAdding)}}><span className='material-symbols-outlined' aria-hidden>{isAdding?'close':'add'}</span>{isAdding?t('cancel'):t('addProduct')}</button>}</PageHeader>

      <main className="w-full max-w-7xl mx-auto px-4 md:px-8 space-y-8">

        {/* Search Bar */}
        <div className="relative mb-4">
          <div className="relative group">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors">
              search
            </span>
            <input
              type="text"
              placeholder={t('searchProducts')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-12 py-4 bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl border-2 border-slate-200/50 dark:border-slate-700/50 rounded-2xl text-slate-900 dark:text-slate-100 font-bold placeholder:text-slate-400 placeholder:font-medium focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all shadow-sm group-hover:shadow-md"
            />
            {searchTerm && (
              <button
                onClick={() => { vibrateShort(); setSearchTerm(''); }}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            )}
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex overflow-x-auto gap-2 pb-1 mb-4 snap-x">
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => { vibrateShort(); setActiveCategory(cat.id); }}
              className={`snap-start whitespace-nowrap px-5 py-2.5 rounded-2xl font-extrabold text-sm transition-all border-2 flex-shrink-0 ${
                activeCategory === cat.id
                  ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20'
                  : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:border-primary/50'
              }`}
            >
              {t(cat.label as keyof TranslationContent)}
            </button>
          ))}
        </div>

        {isAdding && user?.role === 'Owner' && (
          <div className="glass rounded-3xl p-6 md:p-8 premium-shadow animate-slide-up sm:animate-zoom-in border-t-4 border-t-primary">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mb-6">
              {t('addProduct')}
            </h2>
            <form onSubmit={handleAddProduct} className="space-y-5">
              {/* English name + price */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    {t('products')} <span className="text-primary">(English)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. White Sugar Bread"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('minStock')}</label>
                  <input
                    type="number"
                    value={newMinStock}
                    onChange={(e) => setNewMinStock(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                  />
                </div>
                {user?.role === 'Owner' && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('price')}</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                      required
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t('uom')} <span className="text-[10px] font-normal normal-case text-slate-400 ml-1">{t('optional')}</span></label>
                  <input
                    type="text"
                    placeholder="e.g. kg, pcs, g"
                    value={newUom}
                    onChange={(e) => setNewUom(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors appearance-none cursor-pointer"
                  >
                    {categories.filter(c => c.id !== 'All').map(c => (
                      <option key={c.id} value={c.id}>{t(c.label as keyof TranslationContent)}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Localized names */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                    <span>ስም</span>
                    <span className="text-primary font-black">(Amharic)</span>
                    <span className="text-[10px] font-normal normal-case text-slate-400 ml-1">{t('optional')}</span>
                  </label>
                  <input
                    type="text"
                    placeholder="ለምሳሌ፡ ነጭ ስኳር ዳቦ"
                    value={newNameAm}
                    onChange={(e) => setNewNameAm(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                    <span>Maqaa</span>
                    <span className="text-primary font-black">(Afaan Oromoo)</span>
                    <span className="text-[10px] font-normal normal-case text-slate-400 ml-1">{t('optional')}</span>
                  </label>
                  <input
                    type="text"
                    placeholder="fkn. Daabboo Sukkaara Adii"
                    value={newNameOm}
                    onChange={(e) => setNewNameOm(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold focus:border-primary focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <button type="submit" className="w-full md:w-auto px-8 py-4 rounded-xl bg-primary text-white font-bold shadow-lg shadow-primary/20 hover:opacity-90 active:scale-95 transition-all mt-4">
                {t('save')} {t('product')}
              </button>
            </form>
          </div>
        )}

        <div className="catalog-grid">
          {filteredProducts.length === 0 ? (
            <div className="col-span-full p-12 text-center text-slate-500 font-medium glass rounded-3xl border-dashed">
              <span className="material-symbols-outlined text-6xl text-slate-300 dark:text-slate-700 mb-4 block">inventory_2</span>
              {searchTerm ? t('noResults') : t('menuEmpty')}
            </div>
          ) : (
            filteredProducts.map(p => (
              <div key={p.id} className="glass catalog-item">
 <div className="catalog-name">
 <ProductPhoto product={p} editable={canManage}/>
 <div>{p.status==='Pending'&&<small>{t('pending')}</small>}
 <h3>{getProductName(p, language)}
                  </h3>
                  {/* Show English name as subtitle when viewing a different language */}
                  {language !== 'en' && (
                    <p className="text-xs text-slate-400 mt-1 font-medium">{p.name}</p>
                  )}</div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800/50">
                  {editingId === p.id ? (
                    <div className="space-y-3 animate-fade-in">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none flex items-center justify-between">
                          <span>{t('products')}</span>
                          <span className="text-[8px] text-primary italic">English</span>
                        </label>
                        <input
                          type="text"
                          placeholder="English Name"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border-2 border-primary/20 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold focus:border-primary focus:outline-none transition-colors text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none flex items-center justify-between">
                            <span>ስም</span>
                            <span className="text-[8px] text-primary italic">Amharic</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Amharic Name"
                            value={editNameAm}
                            onChange={(e) => setEditNameAm(e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg border-2 border-primary/20 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold focus:border-primary focus:outline-none transition-colors text-sm"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none flex items-center justify-between">
                            <span>Maqaa</span>
                            <span className="text-[8px] text-primary italic">Oromo</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Oromo Name"
                            value={editNameOm}
                            onChange={(e) => setEditNameOm(e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg border-2 border-primary/20 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold focus:border-primary focus:outline-none transition-colors text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">{t('price')}</label>
                          <input
                            type="number"
                            step="0.01"
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg border-2 border-primary/20 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold focus:border-primary focus:outline-none transition-colors text-sm"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">{t('uom')}</label>
                          <input
                            type="text"
                            placeholder="kg, pcs, etc."
                            value={editUom}
                            onChange={(e) => setEditUom(e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg border-2 border-primary/20 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold focus:border-primary focus:outline-none transition-colors text-sm"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Category</label>
                          <select
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg border-2 border-primary/20 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold focus:border-primary focus:outline-none transition-colors text-sm appearance-none cursor-pointer"
                          >
                            {categories.filter(c => c.id !== 'All').map(c => (
                              <option key={c.id} value={c.id}>{t(c.label as keyof TranslationContent)}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <button
                        onClick={() => handleUpdateProduct(p.id)}
                        className="w-full py-2 bg-primary text-white font-black rounded-lg shadow-lg shadow-primary/20 hover:opacity-90 active:scale-95 transition-all text-xs flex items-center justify-center gap-2 mt-1"
                      >
                        <span className="material-symbols-outlined text-sm">save_as</span>
                        {t('save')} {t('product')}
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between mt-2">
                      <div className="space-y-1">
                        <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 flex items-baseline gap-1">
                          <span className="text-sm text-slate-500 font-semibold">{t('etb')}</span>
                          {(p.base_unit_price || 0).toFixed(2)}
                          {p.uom && (
                            <span className="text-sm text-slate-400 font-bold ml-1 italic tracking-tight">/ {p.uom}</span>
                          )}
                        </p>
                      </div>
                      {user?.role === 'Owner' && (
                        <div className="text-left">
                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-normal mb-1">{t('minStock')}</p>
                          <input
                            type="number"
                            aria-label={t("minStock")+" "+p.name} defaultValue={p.min_stock || 0}
                            onBlur={(e) => handleUpdateMinStock(p.id, e.target.value)}
                            className="w-20 text-left bg-transparent border-b border-primary/20 focus:border-primary focus:outline-none text-xs font-black text-primary"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <div className="catalog-actions">
                    {canManage && p.status === 'Pending' && (
                      <button
                        onClick={() => handleConfirmProduct(p.id)}
                        className="p-2 text-green-500 hover:bg-green-500/10 rounded-full transition-colors focus:outline-none"
                        title={t('confirm')}
                      >
                        <span className="material-symbols-outlined text-[20px]">check_circle</span>
                      </button>
                    )}
                    {user?.role === 'Owner' && (
                      <>
                        <button
                          onClick={() => {
                            vibrateShort();
                            if (editingId === p.id) {
                              setEditingId(null);
                            } else {
                              setEditingId(p.id);
                              setEditName(p.name);
                              setEditNameAm(p.name_am || '');
                              setEditNameOm(p.name_om || '');
                              setEditPrice(p.base_unit_price.toString());
                              setEditUom(p.uom || '');
                              setEditCategory(p.category || 'Other');
                            }
                          }}
                          aria-label={t('edit')+' '+p.name} className="p-2 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-full transition-colors focus:outline-none"
                        >
                          <span className="material-symbols-outlined text-[20px]">{editingId === p.id ? 'close' : 'edit'}</span>{editingId===p.id?t('cancel'):t('edit')}
                        </button>
                        <button
                          aria-label={t('delete')+' '+p.name} onClick={() => handleDelete(p.id)}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-full transition-colors focus:outline-none"
                        >
                          <span className="material-symbols-outlined text-[20px]">delete</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
};
