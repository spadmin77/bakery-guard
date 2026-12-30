import { useAuth } from "../../context/AuthContext";
import { ProductPhoto } from "../../components/ProductPhoto";
import { PageHeader } from "../../components/PageHeader";
import React, { useState, useEffect } from "react";
import { useLanguage } from "../../hooks/useLanguage";
import { useRealtime } from "../../hooks/useRealtime";
import { aggregateProduction, getProductName } from "../../lib/productUtils";

export const ProductionList: React.FC = () => {
  const salesOnly = useAuth().user?.role === "Salesperson";
  const { t, language } = useLanguage();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Realtime hook
  const realtimeConfirmed = useRealtime<any[]>("confirmed_production");
  const realtimeMenu = useRealtime<any[]>("product_menu");

  useEffect(() => {
    if (realtimeConfirmed !== undefined && realtimeMenu !== undefined) {
      const aggregated = aggregateProduction(realtimeConfirmed || []);
      for (const product of salesOnly ? [] : realtimeMenu) {
        if (
          product.status === "Confirmed" &&
          !aggregated.some((b) => b.product_type === product.name)
        ) {
          aggregated.push({
            id: product.id,
            product_type: product.name,
            qty: 0,
            unit_price: product.base_unit_price,
          });
        }
      }
      const enriched = aggregated.map((item) => {
        const productInfo = (realtimeMenu || []).find(
          (p) => p.name === item.product_type,
        );
        return {
          ...item,
          photo: productInfo?.photo,
          min_stock: productInfo?.min_stock ?? 0,
          display_name: productInfo
            ? getProductName(productInfo, language)
            : item.product_type,
          uom: productInfo?.uom || "",
        };
      });
      setProducts(salesOnly ? enriched.filter((item) => item.qty > 0) : enriched);
      setLoading(false);
    }
  }, [realtimeConfirmed, realtimeMenu, language, salesOnly]);

  const [search, setSearch] = useState("");

  const filtered = products.filter((p) =>
    p.display_name.toLowerCase().includes(search.toLowerCase()),
  );

  if (loading) return null;

  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen pb-24 font-manrope">
      {/* Header */}
      <PageHeader title={t("stock")}></PageHeader>

      <main className="w-full max-w-7xl mx-auto px-4 md:px-8 space-y-8">
        <div className="relative group">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors">
            search
          </span>
          <input
            type="text"
            placeholder={t("searchProducts")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-4 rounded-[2rem] glass border-2 border-transparent focus:border-primary/30 focus:outline-none font-bold text-slate-900 dark:text-slate-100 transition-all premium-shadow"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.length === 0 ? (
            <div className="col-span-full p-12 text-center text-slate-500 font-medium glass rounded-3xl border-dashed">
              <span className="material-symbols-outlined text-6xl text-slate-300 dark:text-slate-700 mb-4 block">
                inventory_2
              </span>
              {t("noStock")}
            </div>
          ) : (
            filtered.map((product) => (
              <div
                key={product.id}
                className="glass rounded-3xl p-6 premium-shadow flex flex-col justify-between"
              >
                <div className="mb-6">
                  <ProductPhoto product={product} />
                  <h4 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-slate-100 leading-tight mb-2 pr-4">
                    {product.display_name}
                  </h4>
                  <div className="flex items-center gap-2">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                      {t("price")}:{" "}
                      <span className="text-slate-900 dark:text-slate-100">
                        {t("etb")} {product.unit_price}
                      </span>
                    </p>
                    {product.uom && (
                      <span className="text-[8px] font-black bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded uppercase">
                        {product.uom}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800/50 flex justify-between items-end">
                  <div>
                    <span
                      className={`inline-block px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest
                      ${product.qty < product.min_stock ? "bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400" : "bg-primary/10 text-primary dark:bg-primary/20"}
                    `}
                    >
                      {product.qty} {t("stock")}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                      {t("totalValue")}
                    </span>
                    <span className="text-lg font-black text-slate-900 dark:text-slate-100">
                      {t("etb")}{" "}
                      {(product.qty * product.unit_price).toLocaleString()}
                    </span>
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
