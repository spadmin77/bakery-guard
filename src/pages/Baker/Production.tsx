import { displayDate } from "../../lib/business";
import { ProductPhoto } from "../../components/ProductPhoto";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState, ListRow, Tag } from '../../components/ui/List';
import { businessDate } from "../../lib/business";
import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../hooks/useLanguage";
import { useRealtime } from "../../hooks/useRealtime";
import { vibrateShort, vibrateConfirm } from "../../lib/haptics";
import { storage } from "../../lib/storage";
import { LoadingScreen } from "../../components/ui/LoadingScreen";
import { getProductName } from "../../lib/productUtils";
import type { LocalizedProduct } from "../../lib/productUtils";

import type { StoreItem } from "../../types";

type Attempt = { id: string; productId: string; qty: string };
type Draft = { productId: string; qty: string; attempt?: Attempt };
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

  // The last submission keeps its batch ID in the draft. After a refresh, that ID
  // shows whether the batch was saved, and the database refuses a second copy.
  const draftKey = "draft_prod_" + user?.id;
  const attempt = useRef<Attempt | undefined>(undefined);
  const [draft, setDraft] = useState<Draft | null>();
  const [draftReady, setDraftReady] = useState(false);
  const resetForm = () => {
    attempt.current = undefined;
    setUsage({});
    setSelectedProductId("");
    setQty("");
  };

  useEffect(() => {
    storage
      .get<Draft>(draftKey)
      .then((saved) => setDraft(saved ?? null))
      .catch(() => setDraft(null));
  }, []);

  useEffect(() => {
    // Wait for the batch lists before restoring, so a saved batch never reappears.
    if (draft === undefined || !realtimeBatches || !realtimeConfirmed) return;
    const saved = (id?: string) =>
      !!id && [...realtimeBatches, ...realtimeConfirmed].some((b) => b.id === id);
    if (!draftReady) {
      if (draft && !saved(draft.attempt?.id)) {
        attempt.current = draft.attempt;
        setSelectedProductId(draft.productId || "");
        setQty(draft.qty || "");
      }
      setDraftReady(true);
    } else if (
      saved(attempt.current?.id) &&
      attempt.current?.productId === selectedProductId &&
      attempt.current.qty === qty
    )
      resetForm();
  }, [draft, draftReady, realtimeBatches, realtimeConfirmed, selectedProductId, qty]);

  useEffect(() => {
    if (!draftReady) return;
    void storage
      .set(draftKey, { productId: selectedProductId, qty, attempt: attempt.current })
      .catch(() => {});
  }, [draftReady, selectedProductId, qty]);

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
    // Retrying the same entry reuses its ID. A changed entry is a new batch.
    const previous = attempt.current;
    const id =
      previous?.productId === selectedProductId && previous.qty === qty
        ? previous.id
        : crypto.randomUUID();
    attempt.current = { id, productId: selectedProductId, qty };
    try {
      await storage
        .set(draftKey, { productId: selectedProductId, qty, attempt: attempt.current })
        .catch(() => {});
      const newBatch = {
        id,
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
      resetForm();
      await storage.remove(draftKey);
    } catch (err: any) {
      if (/production_batches_pkey/.test(err.message)) {
        // An earlier try was saved even though its reply was lost.
        resetForm();
        await storage.changed("production_batches");
        return;
      }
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
            <div>
              <h2>{t("products")}</h2>
              <p className="hint">{t("batchReviewHelp")}</p>
            </div>

            <div className="relative w-full sm:w-auto sm:min-w-[300px] group">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors text-xl">
                search
              </span>
              <input
                type="text"
                aria-label={t('searchProducts')} placeholder={t("searchProducts")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-12"
              />
              {searchTerm && (
                <button
                  type="button"
                  aria-label={t("cancel")}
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

          <div className="picker-grid">
            {filteredMenu.length === 0 ? (
              <EmptyState icon="bakery_dining">{searchTerm ? t("noResults") : t("menuEmpty")}</EmptyState>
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
                    className={isActive ? "product-picker selected" : "product-picker glass"}
                  >
                    {!isActive && <ProductPhoto product={p} />}
                    {/* Info or Input */}
                    {!isActive ? (
                      <div className="picker-info">
                        <h3>{getProductName(p, language)}</h3>
                        <div>
                          <span>{t("etb")} {p.base_unit_price}</span>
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
                              <Tag tone={isDone ? "good" : "plain"}>
                                {t("target")} {actual}/{target.target_qty}
                              </Tag>
                            );
                          })()}
                        </div>
                      </div>
                    ) : (
                      <div
                        className="picker-form"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="picker-title">
                          <h3>{getProductName(p, language)}</h3>
                          <button
                            type="button"
                            className="icon-button"
                            aria-label={t("cancel")}
                            onClick={() => {
                              setUsage({});
                              setSelectedProductId("");
                              setQty("");
                            }}
                          >
                            <span className="material-symbols-outlined" aria-hidden>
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
                        <div className="picker-submit">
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
                          />
                          <button
                            onClick={handleSubmit}
                            disabled={
                              !Number.isInteger(Number(qty)) ||
                              Number(qty) <= 0 ||
                              saving ||
                              invalid
                            }
                            type="button"
                            className="action"
                          >
                            {saving ? (
                              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            ) : (
                              <>
                                <span className="material-symbols-outlined">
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
        <section className="panel">
          <div className="section-head"><h2>{t("recentSubmissions")}</h2></div>
          {history.length === 0 ? (
            <EmptyState icon="history">{t("readyFirstBatch")}</EmptyState>
          ) : (
            <div className="list">
              {history.map((item) => (
                <ListRow
                  key={item.id}
                  title={item.product_type}
                  meta={<>{item.produced_qty} {t("units")} · {displayDate(item.date)}</>}
                >
                  <Tag tone={item.status === "Confirmed" ? "good" : "warn"}>
                    {item.status === "Confirmed" ? t("confirmed") : t("pending")}
                  </Tag>
                </ListRow>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
