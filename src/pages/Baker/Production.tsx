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
import { can } from "../../lib/permissions";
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
  const submits = can(user, "batches.submit");
  const deletes = can(user, "batches.delete");
  const [saving, setSaving] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [productMenu, setProductMenu] = useState<LocalizedProduct[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  // Use Realtime hooks
  const realtimeMenu = useRealtime<any[]>("product_menu");
  const realtimeBatches = useRealtime<any[]>("pending_batches");
  const realtimeConfirmed = useRealtime<any[]>("confirmed_production");
  const rejected = useRealtime<any[]>("rejected_batches");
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
    if (isLocked || !submits) return;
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

  const handleDelete = async (id: string) => {
    if (!window.confirm(t("deleteThisBatch") + "?")) return;
    try {
      await storage.delete("confirmed_production", id);
    } catch (err: any) {
      alert(err.message || t("syncError"));
    }
  };

  if (loading) return <LoadingScreen />;

  const today = businessDate();
  const sum = (rows: any[], key: string) =>
    rows.reduce((total, row) => total + Number(row[key] || 0), 0);
  const approved = realtimeConfirmed.filter((b) => b.date === today);
  const goals = new Map(
    (realtimeTargets ?? [])
      .filter((goal) => goal.date === today)
      .map((goal) => [
        goal.product_type as string,
        {
          size: Number(goal.target_qty),
          done: sum(approved.filter((b) => b.product_type === goal.product_type), "produced_qty"),
        },
      ]),
  );
  const met = [...goals.values()].filter((goal) => goal.done >= goal.size).length;
  const left = (name: string) => {
    const goal = goals.get(name);
    return goal ? Math.max(0, goal.size - goal.done) : 0;
  };
  // Products still short of today's target come first.
  const search = searchTerm.trim().toLowerCase();
  const products = productMenu
    .filter((p) =>
      [getProductName(p, language), p.name, p.name_am, p.name_om].some((name) =>
        name?.toLowerCase().includes(search),
      ),
    )
    .sort((a, b) => left(b.name) - left(a.name));
  const history = [...realtimeBatches, ...realtimeConfirmed, ...(rejected ?? [])]
    .filter((b) => deletes || b.submitted_by === user?.id)
    .sort((a, b) => +new Date(b.created_at || b.date) - +new Date(a.created_at || a.date))
    .slice(0, 10);
  const units = Number(qty) || 0;
  const ready = Number.isInteger(Number(qty)) && Number(qty) > 0 && !saving && !invalid;
  const open = submits && !isLocked;

  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen pb-24 font-manrope">
      <PageHeader title={t("production")}></PageHeader>

      <main className="w-full max-w-7xl mx-auto px-4 md:px-8 space-y-8">
        <div className="metrics bake-totals">
          <section className="metric">
            <div>{t("approvedToday")}</div>
            <strong>{sum(approved, "produced_qty").toLocaleString()} <small>{t("units")}</small></strong>
          </section>
          <section className="metric">
            <div>{t("waitingApproval")}</div>
            <strong>{realtimeBatches.length}</strong>
          </section>
          {goals.size > 0 && (
            <section className="metric">
              <div>{t("targetsMet")}</div>
              <strong>{met} / {goals.size}</strong>
            </section>
          )}
        </div>

        {!open && (
          <p className="notice">
            <span className="material-symbols-outlined" aria-hidden>{isLocked ? "lock" : "info"}</span>
            {isLocked ? t("dayLocked") : t("cannotSubmit")}
          </p>
        )}

        <div className="bake-layout">
          <section>
            <div className="section-head">
              <h2>{t("products")}</h2>
              <input
                type="search"
                className="bake-search"
                aria-label={t("searchProducts")}
                placeholder={t("searchProducts")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <p className="hint bake-help">{t("batchReviewHelp")}</p>

            <div className="picker-grid">
              {products.length === 0 && (
                <EmptyState icon="bakery_dining">{search ? t("noResults") : t("menuEmpty")}</EmptyState>
              )}
              {products.map((p) => {
                const name = getProductName(p, language);
                const goal = goals.get(p.name);
                const stock = sum(realtimeConfirmed.filter((b) => b.product_type === p.name), "qty");
                const missing = left(p.name);
                const status = (
                  <p>
                    <span>{stock.toLocaleString()} {t("inStock")}</span>
                    {goal && (
                      <Tag tone={missing ? "warn" : "good"}>
                        {t("target")} {goal.done}/{goal.size}
                      </Tag>
                    )}
                  </p>
                );

                if (selectedProductId !== p.id)
                  return (
                    <button
                      type="button"
                      key={p.id}
                      className="product-picker glass"
                      disabled={!open}
                      onClick={() => {
                        vibrateShort();
                        setUsage({});
                        setSelectedProductId(p.id);
                        setQty("");
                      }}
                    >
                      <ProductPhoto product={p} />
                      <div className="picker-info">
                        <h3>{name}</h3>
                        {status}
                        {goal && (
                          <progress
                            className={missing ? "" : "done"}
                            max={goal.size || 1}
                            value={Math.min(goal.done, goal.size)}
                            aria-label={t("target") + " " + name}
                          />
                        )}
                      </div>
                    </button>
                  );

                return (
                  <form key={p.id} className="product-picker selected" onSubmit={handleSubmit}>
                    <div className="picker-form">
                      <div className="picker-title">
                        <div className="picker-info">
                          <h3>{name}</h3>
                          {status}
                        </div>
                        <button type="button" className="icon-button" aria-label={t("cancel")} onClick={resetForm}>
                          <span className="material-symbols-outlined" aria-hidden>close</span>
                        </button>
                      </div>
                      <div className="stepper">
                        <button type="button" aria-label={t("qty") + " −1"} disabled={units <= 1} onClick={() => setQty(String(units - 1))}>−</button>
                        <input
                          autoFocus
                          type="number"
                          aria-label={t("qty")}
                          min={1}
                          step={1}
                          inputMode="numeric"
                          value={qty}
                          onChange={(e) => {
                            if (e.target.value.length <= 4) setQty(e.target.value);
                          }}
                          placeholder="0"
                        />
                        <button type="button" aria-label={t("qty") + " +1"} disabled={units >= 9999} onClick={() => setQty(String(Math.floor(units) + 1))}>+</button>
                      </div>
                      <div className="quick-amounts">
                        {[10, 50].map((n) => (
                          <button type="button" key={n} disabled={units + n > 9999} onClick={() => setQty(String(Math.floor(units) + n))}>+{n}</button>
                        ))}
                        {missing > 0 && missing <= 9999 && (
                          <button type="button" onClick={() => setQty(String(missing))}>
                            {t("target")}: {missing}
                          </button>
                        )}
                      </div>

                      {!!available.length && (
                        <details className="material-picker">
                          <summary>
                            {t("materialsUsed")} <small>{materials.length || t("optional")}</small>
                          </summary>
                          {available.map((item) => (
                            <label key={item.id}>
                              <span>
                                {item.item_name}
                                <small>{item.qty} {item.uom} {t("inStock")}</small>
                              </span>
                              <input
                                type="number"
                                inputMode="decimal"
                                placeholder="0"
                                min="0"
                                max={item.qty}
                                step="any"
                                value={usage[item.id] ?? ""}
                                onChange={(e) => setUsage({ ...usage, [item.id]: e.target.value })}
                              />
                            </label>
                          ))}
                        </details>
                      )}
                      {invalid && <small role="alert">{t("insufficientStock")}</small>}
                      <button type="submit" className="action" disabled={!ready}>
                        <span className="material-symbols-outlined" aria-hidden>add_task</span>
                        {saving ? t("saving") : t("submitBatch")}
                      </button>
                    </div>
                  </form>
                );
              })}
            </div>
          </section>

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
                    meta={<>{item.produced_qty ?? item.qty} {t("units")} · {displayDate(item.date)}</>}
                  >
                    <Tag tone={item.status === "Confirmed" ? "good" : item.status === "Rejected" ? "bad" : "warn"}>
                      {t(item.status === "Confirmed" ? "confirmed" : item.status === "Rejected" ? "rejected" : "pending")}
                    </Tag>
                    {deletes && !isLocked && item.status === "Confirmed" && item.date === today &&
                      item.qty === item.produced_qty && !item.materials?.length && (
                      <button
                        type="button"
                        className="icon-button danger"
                        title={t("deleteThisBatch")}
                        aria-label={t("deleteThisBatch") + " " + item.product_type}
                        onClick={() => handleDelete(item.id)}
                      >
                        <span className="material-symbols-outlined" aria-hidden>delete</span>
                      </button>
                    )}
                  </ListRow>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};
