import { displayDate } from "../../lib/business";
import { ProductPhoto } from "../../components/ProductPhoto";
import { PageHeader } from "../../components/PageHeader";
import { businessDate } from "../../lib/business";
import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../hooks/useLanguage";
import { useRealtime } from "../../hooks/useRealtime";
import { vibrateShort, vibrateConfirm } from "../../lib/haptics";
import { storage } from "../../lib/storage";
import { LoadingScreen } from "../../components/ui/LoadingScreen";
import { getProductName } from "../../lib/productUtils";
import type { LocalizedProduct } from "../../lib/productUtils";

import type { StoreItem } from "../../types";
export const Production: React.FC = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [selectedProductId, setSelectedProductId] = useState("");
  const supplies = useRealtime<StoreItem[]>("store_inventory");
  const [usage, setUsage] = useState<Record<string, string>>({});
  const available = (supplies ?? []).filter((i) =>
    ["Ingredient", "Packaging"].includes(i.tag),
  );
  const materials = Object.entries(usage)
    .filter(([, n]) => n !== "")
    .map(([id, n]) => {
      const item = available.find((i) => i.id === id);
      return { id, qty: Number(n), uom: item?.uom, item_name: item?.item_name };
    });
  const invalid = materials.some(
    (m) =>
      !(m.qty > 0) || m.qty > (available.find((i) => i.id === m.id)?.qty ?? 0),
  );
  const [qty, setQty] = useState("");
  const [saving, setSaving] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [productMenu, setProductMenu] = useState<LocalizedProduct[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  // Use Realtime hooks
  const realtimeMenu = useRealtime<any[]>("product_menu");
  const realtimeBatches = useRealtime<any[]>("pending_batches");
  const realtimeConfirmed = useRealtime<any[]>("confirmed_production");
  const realtimeLocks = useRealtime<any[]>("day_locks");
  const realtimeTargets = useRealtime<any[]>("production_targets");

  useEffect(() => {
    if (realtimeMenu) {
      const confirmed = (realtimeMenu as any[])
        .filter((p: any) => (p.status || "Confirmed") === "Confirmed")
        .map((p: any) => ({
          id: p.id,
          name: p.name,
          photo: p.photo,
          name_am: p.name_am ?? null,
          name_om: p.name_om ?? null,
          base_unit_price: p.base_unit_price ?? p.base_price ?? 0,
          status: p.status || "Confirmed",
        }));
      setProductMenu(confirmed);
    }
  }, [realtimeMenu]);

  useEffect(() => {
    if (realtimeLocks) {
      const today = businessDate();
      setIsLocked(realtimeLocks.some((l: any) => l.date === today));
    }
  }, [realtimeLocks]);

  useEffect(() => {
    if (realtimeBatches !== undefined && realtimeConfirmed !== undefined) {
      const allRecords = [
        ...(realtimeBatches || []),
        ...(realtimeConfirmed || []),
      ];
      const myHistory = allRecords
        .filter((b) => b.submitted_by === user?.id)
        .sort((a, b) => {
          const dateA = new Date(a.created_at || a.date).getTime();
          const dateB = new Date(b.created_at || b.date).getTime();
          return dateB - dateA;
        });
      setHistory(myHistory.slice(0, 10));
    }
  }, [realtimeBatches, realtimeConfirmed, user?.id]);

  useEffect(() => {
    const loadDraft = async () => {
      const draft = await storage.get<{ productId: string; qty: string }>(
        "draft_prod_" + user?.id,
      );
      if (draft) {
        if (draft.productId) setSelectedProductId(draft.productId);
        if (draft.qty) setQty(draft.qty);
      }
    };
    loadDraft();
  }, []);

  useEffect(() => {
    storage.set("draft_prod_" + user?.id, {
      productId: selectedProductId,
      qty,
    });
  }, [selectedProductId, qty]);

  const loading =
    realtimeBatches === undefined ||
    realtimeConfirmed === undefined ||
    realtimeMenu === undefined;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) return;
    const menuItem = productMenu.find((p) => p.id === selectedProductId);
    if (
      !menuItem ||
      saving ||
      !Number.isInteger(Number(qty)) ||
      Number(qty) <= 0 ||
      invalid
    )
      return;

    vibrateConfirm();
    setSaving(true);

    const today = businessDate();
    try {
      const newBatch = {
        id: crypto.randomUUID(),
        date: today,
        product_type: menuItem.name,
        qty: Number(qty),
        materials,
        unit_price: menuItem.base_unit_price || 0,
        status: "Pending",
        submitted_by: user?.id || null,
        confirmed_at: null,
        created_at: new Date().toISOString(),
      };
      // GRANULAR ADD: Much faster than fetching the whole list
      await storage.add("pending_batches", newBatch);
      setUsage({});
      setSelectedProductId("");
      setQty("");
      await storage.remove("draft_prod_" + user?.id);
    } catch (err: any) {
      console.error("Production sync failed:", err);
      alert(err.message || t("syncError"));
    } finally {
      setSaving(false);
    }
  };

  const filteredMenu = productMenu.filter((p) => {
    const search = searchTerm.toLowerCase();
    const localizedName = getProductName(p, language).toLowerCase();
    const englishName = p.name.toLowerCase();
    const amharicName = (p.name_am || "").toLowerCase();
    const oromoName = (p.name_om || "").toLowerCase();

    return (
      localizedName.includes(search) ||
      englishName.includes(search) ||
      amharicName.includes(search) ||
      oromoName.includes(search)
    );
  });

  if (loading) return <LoadingScreen />;

  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen pb-24 font-manrope">
      {/* Header */}
      <PageHeader title={t("production")}></PageHeader>

      <main className="w-full max-w-7xl mx-auto px-4 md:px-8 space-y-8">
        {/* Product Selection Grid */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest leading-none">
              {t("products")}
            </h2>

            <div className="relative w-full sm:w-auto sm:min-w-[300px] group">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors text-xl">
                search
              </span>
              <input
                type="text"
                aria-label={t('searchProducts')} placeholder={t("searchProducts")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-12 py-3 bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl border-2 border-slate-200/50 dark:border-slate-700/50 rounded-2xl text-slate-900 dark:text-slate-100 font-bold placeholder:text-slate-400 placeholder:font-medium focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all shadow-sm group-hover:shadow-md"
              />
              {searchTerm && (
                <button
                  onClick={() => {
                    vibrateShort();
                    setSearchTerm("");
                  }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-slate-400"
                >
                  <span className="material-symbols-outlined text-lg">
                    close
                  </span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredMenu.length === 0 ? (
              <div className="col-span-full p-8 text-center text-slate-500 font-medium glass rounded-3xl border-dashed">
                {searchTerm ? t("noResults") : t("menuEmpty")}
              </div>
            ) : (
              filteredMenu.map((p) => {
                const isActive = selectedProductId === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      if (!isLocked && !isActive) {
                        vibrateShort();
                        setUsage({});
                        setSelectedProductId(p.id);
                        setQty("");
                      }
                    }}
                    tabIndex={isActive ? -1 : 0}
                    onKeyDown={(e) => {
                      if (!isActive && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        e.currentTarget.click();
                      }
                    }}
                    className={`product-picker relative overflow-hidden p-4 sm:p-5 rounded-3xl border-2 transition-all cursor-pointer group premium-shadow ${
                      isActive
                        ? "bg-primary border-primary shadow-lg shadow-primary/20 text-white flex flex-col gap-3"
                        : "glass border-transparent hover:border-primary/30 text-slate-900 dark:text-slate-100 flex items-center gap-3"
                    }`}
                  >
                    {!isActive && <ProductPhoto product={p} />}
                    {/* Info or Input */}
                    {!isActive ? (
                      <div className="flex-1 overflow-hidden">
                        <h3 className="font-extrabold tracking-tight text-base truncate leading-tight mb-1">
                          {getProductName(p, language)}
                        </h3>
                        <div className="flex items-center justify-between">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                            {t("etb")} {p.base_unit_price}
                          </p>
                          {(() => {
                            const today = businessDate();
                            const target = (realtimeTargets || []).find(
                              (t: any) =>
                                t.date === today && t.product_type === p.name,
                            );
                            if (!target) return null;
                            const actual = (realtimeConfirmed || [])
                              .filter(
                                (c: any) =>
                                  c.date === today && c.product_type === p.name,
                              )
                              .reduce(
                                (sum, c) => sum + (c.produced_qty || 0),
                                0,
                              );
                            const isDone = actual >= target.target_qty;
                            return (
                              <div
                                className={`flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-tighter ${isDone ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-500"}`}
                              >
                                <span className="material-symbols-outlined text-[12px]">
                                  {isDone ? "star" : "flag"}
                                </span>
                                {actual}/{target.target_qty}
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    ) : (
                      <div
                        className="flex-1 flex flex-col gap-3 mt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-between">
                          <div className="min-w-0 pr-2">
                            <h3 className="font-extrabold tracking-tight text-white text-sm sm:text-base leading-tight truncate">
                              {getProductName(p, language)}
                            </h3>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setUsage({});
                              setSelectedProductId("");
                              setQty("");
                            }}
                            className="w-7 h-7 shrink-0 flex items-center justify-center rounded-full bg-white/20 text-white hover:bg-white hover:text-primary transition-colors focus:outline-none"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              close
                            </span>
                          </button>
                        </div>

                        {!!available.length && (
                          <details className="material-picker">
                            <summary>
                              {t("inventory")} · {materials.length}
                            </summary>
                            {available.map((item) => (
                              <label key={item.id}>
                                <span>
                                  {item.item_name} · {item.qty} {item.uom}
                                </span>
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  placeholder="0"
                                  min="0"
                                  max={item.qty}
                                  step="any"
                                  value={usage[item.id] ?? ""}
                                  onChange={(e) =>
                                    setUsage({
                                      ...usage,
                                      [item.id]: e.target.value,
                                    })
                                  }
                                />
                              </label>
                            ))}
                          </details>
                        )}
                        {invalid && (
                          <small role="alert">
                            {t("inventory")} · {t("error")}
                          </small>
                        )}
                        <div className="flex gap-2 sm:gap-3 h-[46px]">
                          <input
                            autoFocus
                            type="number"
                            aria-label={t("qty")} min={1} step={1} inputMode="numeric"
                            value={qty}
                            onChange={(e) => {
                              if (e.target.value.length <= 4)
                                setQty(e.target.value);
                            }}
                            placeholder={t("qty")}
                            className="w-20 sm:w-24 bg-white/10 border-2 border-white/20 rounded-xl px-2 py-0 text-lg sm:text-xl text-center font-black text-white placeholder:text-white/40 focus:outline-none focus:border-white/50 transition-colors shadow-inner"
                          />
                          <button
                            onClick={handleSubmit}
                            disabled={
                              !Number.isInteger(Number(qty)) ||
                              Number(qty) <= 0 ||
                              saving ||
                              invalid
                            }
                            className="flex-1 bg-white text-primary font-extrabold px-3 rounded-xl shadow-lg shadow-black/10 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5 text-[13px] sm:text-sm shrink-0"
                          >
                            {saving ? (
                              <div className="w-4 h-4 border-2 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                            ) : (
                              <>
                                <span className="material-symbols-outlined text-[18px]">
                                  add_task
                                </span>
                                {t("add")}
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Recent Submissions and History */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <div className="space-y-6">
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest">
              {t("recentSubmissions")}
            </h2>
            <div className="space-y-3">
              {history.length === 0 ? (
                <div className="glass p-10 rounded-[2rem] border-2 border-dashed border-slate-200 dark:border-slate-800 text-center opacity-50 premium-shadow">
                  <span className="material-symbols-outlined text-4xl mb-2 text-slate-400">
                    history
                  </span>
                  <p className="font-bold italic text-slate-500">
                    {t("readyFirstBatch")}
                  </p>
                </div>
              ) : (
                history.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`glass p-5 rounded-3xl premium-shadow flex justify-between items-center group transition-all ${
                      idx === 0 ? "ring-2 ring-primary/30" : ""
                    }`}
                  >
                    <div className="flex gap-3 sm:gap-4 items-center min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 sm:w-12 sm:h-12 flex-shrink-0 rounded-xl sm:rounded-2xl flex items-center justify-center ${
                          item.status === "Confirmed"
                            ? "bg-green-100 text-green-600 dark:bg-green-500/20 dark:text-green-400"
                            : "bg-primary/10 text-primary"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[20px] sm:text-[24px]">
                          soup_kitchen
                        </span>
                      </div>
                      <div className="min-w-0 flex-1 pr-2">
                        <h4 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm md:text-base group-hover:text-primary transition-colors truncate">
                          {item.product_type}
                        </h4>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1 truncate">
                          {item.produced_qty} {t("units")} •{" "}
                          {displayDate(item.date)}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest ${
                        item.status === "Confirmed"
                          ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                          : "bg-primary/10 text-primary dark:bg-primary/20"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        {item.status === "Confirmed"
                          ? "check_circle"
                          : "schedule"}
                      </span>
                      <span className="hidden sm:inline-block">
                        {item.status === "Confirmed"
                          ? t("confirmed")
                          : t("pending")}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="glass p-8 rounded-[2rem]  flex flex-col justify-center items-center text-center gap-4 border border-primary/20">
            <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-primary mb-2 shadow-lg shadow-primary/10">
              <span className="material-symbols-outlined text-4xl">
                inventory
              </span>
            </div>
            <h3 className="font-manrope font-black text-xl text-slate-900 dark:text-slate-100 leading-tight">
              {t("batchReviewTitle")}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xs leading-relaxed">
              {t("batchReviewHelp")}
            </p>
          </div>
        </section>
      </main>
    </div>
  );
};
