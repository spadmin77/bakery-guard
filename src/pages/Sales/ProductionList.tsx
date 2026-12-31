import { useAuth } from "../../context/AuthContext";
import { ProductPhoto } from "../../components/ProductPhoto";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState, Tag } from '../../components/ui/List';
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

        <div className="stock-grid">
          {filtered.length === 0 ? (
            <EmptyState icon="inventory_2">{search ? t("noResults") : t("noStock")}</EmptyState>
          ) : (
            filtered.map((product) => (
              <div key={product.id} className="glass stock-card">
                <ProductPhoto product={product} />
                <div className="picker-info">
                  <h3>{product.display_name}</h3>
                  <p>
                    <span>{t("etb")} {product.unit_price}{product.uom && " / " + product.uom}</span>
                    <span>{t("totalValue")} {t("etb")} {(product.qty * product.unit_price).toLocaleString()}</span>
                  </p>
                  <div>
                    <strong>{product.qty} <small>{product.uom || t("units")}</small></strong>
                    {product.qty < product.min_stock && (
                      <Tag tone="bad">{t("minStock")} {product.min_stock}</Tag>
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
