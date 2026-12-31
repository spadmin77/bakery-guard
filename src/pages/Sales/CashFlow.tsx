import { useMemo, useState } from "react";
import { PageHeader } from "../../components/PageHeader";
import { ProductPhoto } from "../../components/ProductPhoto";
import { EmptyState, ListRow } from "../../components/ui/List";
import { ReceiptModal, type Receipt } from "../../components/ui/ReceiptModal";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../hooks/useLanguage";
import { useRealtime } from "../../hooks/useRealtime";
import { businessDate } from "../../lib/business";
import { vibrateConfirm, vibrateShort } from "../../lib/haptics";
import { can } from "../../lib/permissions";
import { aggregateProduction, getProductName, type LocalizedProduct } from "../../lib/productUtils";
import { receiptNumber } from "../../lib/report";
import { storage } from "../../lib/storage";

type Row = Record<string, any>;
/** Product name → quantity as typed, in the order added. */
type Cart = [product: string, units: string][];

export const CashFlow = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const confirmed = useRealtime<Row[]>("confirmed_production");
  const sales = useRealtime<Row[]>("sales_records");
  const locks = useRealtime<Row[]>("day_locks");
  const menu = useRealtime<LocalizedProduct[]>("product_menu");
  const [search, setSearch] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [selling, setSelling] = useState(false);
  const [open, setOpen] = useState(false);
  /** The product whose typed quantity was just lowered to the stock left. */
  const [limited, setLimited] = useState("");

  // The cart survives a look at another page, and belongs to one person.
  const cartKey = "cart_" + user?.id;
  const [cart, setCart] = useState<Cart>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(cartKey) ?? "[]");
    } catch {
      return [];
    }
  });
  function changeCart(next: Cart) {
    setCart(next);
    sessionStorage.setItem(cartKey, JSON.stringify(next));
  }

  const stock = useMemo(() => aggregateProduction(confirmed ?? []).filter((p) => p.qty > 0), [confirmed]);
  if (!confirmed || !sales || !locks) return null;

  const today = businessDate();
  const isLocked = locks.some((l) => l.date === today);
  const todaySales = sales
    .filter((sale) => sale.date === today)
    .sort((a, b) => (b.created_at || b.date).localeCompare(a.created_at || a.date));
  const sells = can(user, "sales.record");
  const reverses = can(user, "sales.reverse");
  const listed = (name: string) => menu?.find((p) => p.name === name);
  const label = (name: string) => {
    const product = listed(name);
    return product ? getProductName(product, language) : name;
  };
  const money = (value: number) => t("etb") + " " + value.toLocaleString();
  const found = stock.filter((p) => label(p.product_type).toLowerCase().includes(search.toLowerCase()));

  const lines = cart.map(([product, typed]) => {
    const item = stock.find((p) => p.product_type === product);
    const units = Number(typed);
    const available = item?.qty ?? 0;
    return {
      product,
      typed,
      units,
      available,
      price: Number(item?.unit_price ?? 0),
      problem: units > available ? available + " " + t("left") : !Number.isInteger(units) || units < 1 ? t("enterQuantity") : "",
    };
  });
  const problem = lines.some((line) => line.problem);
  const count = lines.reduce((sum, line) => sum + (line.units || 0), 0);
  const total = lines.reduce((sum, line) => sum + (line.units || 0) * line.price, 0);
  const expanded = open || problem;

  /** Whole numbers up to the stock left. Zero or an empty box takes the product out of the cart. */
  function setUnits(product: string, wanted: number) {
    const available = stock.find((p) => p.product_type === product)?.qty ?? 0;
    const units = Math.min(Math.trunc(wanted) || 0, available);
    setLimited(wanted > available ? product : "");
    if (units <= 0) changeCart(cart.filter(([name]) => name !== product));
    else if (cart.some(([name]) => name === product))
      changeCart(cart.map(([name, old]) => [name, name === product ? String(units) : old]));
    else changeCart([...cart, [product, String(units)]]);
  }
  function step(product: string, units: number) {
    vibrateShort();
    setUnits(product, units);
  }
  function empty() {
    changeCart([]);
    setLimited("");
    setOpen(false);
  }

  async function sell() {
    if (!sells || isLocked || selling || problem || !lines.length) return;
    vibrateConfirm();
    (document.activeElement as HTMLElement | null)?.blur();
    setSelling(true);
    try {
      const sale = await storage.sell(lines.map(({ product, units, price }) => ({ product, units, price })), today);
      if (!sale.queued) setReceipt(sale);
      empty();
    } catch (e) {
      const message = e instanceof Error ? e.message : t("syncError");
      alert(/could not find the function/i.test(message) ? t("cartUpgrade") : message);
    } finally {
      setSelling(false);
    }
  }
  async function reverse(id: string) {
    if (!window.confirm(t("deleteThisSale") + "?")) return;
    try {
      await storage.rpc("reverse_sale", { sale_id: id });
    } catch (e) {
      alert(e instanceof Error ? e.message : t("syncError"));
    }
  }

  return (
    <div>
      <PageHeader title={t("pointOfSale")} />
      <main>
        {isLocked && (
          <p className="notice">
            <span className="material-symbols-outlined" aria-hidden>lock</span>
            {t("dayLocked")}
          </p>
        )}
        <div className={sells ? "checkout" : ""}>
          <section>
            <div className="section-head">
              <h2>{t("selectItemRecordSale")}</h2>
              <label className="checkout-search">
                <span className="material-symbols-outlined" aria-hidden>search</span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label={t("searchProducts")}
                  placeholder={t("searchProducts")}
                />
              </label>
            </div>
            {found.length === 0 ? (
              <EmptyState icon="inventory_2">{search ? t("noResults") : t("noAvailableStock")}</EmptyState>
            ) : (
              <div className="picker-grid">
                {found.map((p) => {
                  const inCart = lines.find((line) => line.product === p.product_type);
                  const name = label(p.product_type);
                  const units = inCart?.units ?? 0;
                  const off = isLocked || selling;
                  return (
                    <div key={p.product_type} className={"stock-card sale-card glass" + (inCart ? " in-cart" : "")}>
                      <ProductPhoto product={listed(p.product_type)} />
                      <div className="picker-info">
                        <h3>{name}</h3>
                        <p><span>{money(p.unit_price)}</span><span role="status" className={inCart?.problem || limited === p.product_type ? "tone-bad" : ""}>{limited === p.product_type ? t("onlyLeft").replace("{n}", String(p.qty)) : p.qty + " " + t("left")}</span></p>
                      </div>
                      {sells && (
                        <div className="stepper">
                          <button type="button" aria-label={name + " −1"} disabled={off || units <= 0} onClick={() => step(p.product_type, Math.ceil(units) - 1)}>−</button>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            step={1}
                            placeholder="0"
                            aria-label={t("qty") + " " + name}
                            aria-invalid={!!inCart?.problem}
                            disabled={off}
                            value={inCart?.typed ?? ""}
                            onFocus={(e) => e.currentTarget.select()}
                            onChange={(e) => setUnits(p.product_type, Number(e.target.value))}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") e.currentTarget.blur();
                              if (/^[.,eE+-]$/.test(e.key)) e.preventDefault();
                            }}
                          />
                          <button type="button" aria-label={name + " +1"} disabled={off || units >= p.qty} onClick={() => step(p.product_type, Math.floor(units) + 1)}>+</button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {sells && (
            <section
              className={"panel cart" + (expanded ? " open" : "")}
              aria-label={t("cart")}
              // On phones the bar moves when typing ends. Keep the focus, so a tap on Sell cannot miss.
              onMouseDown={(e) => !(e.target instanceof HTMLInputElement) && e.preventDefault()}
            >
              <div className="cart-lines">
                <div className="section-head">
                  <h2>{t("cart")}</h2>
                  {lines.length > 0 && (
                    <button type="button" className="text-button" disabled={selling} onClick={empty}>{t("clearAll")}</button>
                  )}
                </div>
                {lines.length === 0 ? (
                  <EmptyState icon="shopping_basket">{t("cartEmpty")}</EmptyState>
                ) : (
                  <ul>
                    {lines.map(({ product, units, price, problem }) => (
                      <li key={product}>
                        <div className="cart-name">
                          <div>
                            <h3>{label(product)}</h3>
                            <small className={problem ? "tone-bad" : ""} role={problem ? "alert" : undefined}>{problem || units + " × " + money(price)}</small>
                          </div>
                          <strong>{money((units || 0) * price)}</strong>
                          <button type="button" className="icon-button" disabled={selling} aria-label={t("removeFromCart") + " " + label(product)}
                            onClick={() => setUnits(product, 0)}>
                            <span className="material-symbols-outlined" aria-hidden>delete</span>
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="cart-foot">
                  <button type="button" className="cart-toggle" aria-expanded={expanded} onClick={() => setOpen(!expanded)}>
                    <span>{t("cart")} · {count} {t("items")} <i className="material-symbols-outlined" aria-hidden>{expanded ? "expand_more" : "expand_less"}</i></span>
                    <strong>{money(total)}</strong>
                  </button>
                  <div className="cart-total">
                    <span>{t("total")} · {count} {t("items")}</span>
                    <strong>{money(total)}</strong>
                  </div>
                  <button type="button" className="action" disabled={problem || !lines.length || isLocked || selling} onClick={sell}>
                    <span className="material-symbols-outlined" aria-hidden>check_circle</span>
                    {selling ? t("saving") : t("sell")}
                  </button>
              </div>
            </section>
          )}
        </div>

        {can(user, "sales.history") && (
          <section className="panel">
            <div className="section-head"><h2>{t("historyLog")} <small>{t("today")}</small></h2></div>
            {todaySales.length === 0 ? (
              <EmptyState icon="receipt_long">{t("noSalesRecordedToday")}</EmptyState>
            ) : (
              <div className="list">
                {todaySales.map((sale) => (
                  <ListRow
                    key={sale.id}
                    title={sale.product_type}
                    meta={<>
                      <p>{sale.qty} {t("units")} × {money(sale.unit_price)} · {t("receipt")} #{receiptNumber(sale)}</p>
                      <p>{t("soldBy")}: {sale.seller_name || (sale.sold_by === user?.id ? user?.name : t("staff"))}</p>
                    </>}
                    value={money(sale.total)}
                  >
                    {reverses && !sale.order_id && !sale.queued && !isLocked && (
                      <button type="button" className="icon-button danger" title={t("deleteThisSale")} aria-label={t("deleteThisSale") + " " + sale.product_type} onClick={() => reverse(sale.id)}>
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
      {receipt && <ReceiptModal data={receipt} onClose={() => setReceipt(null)} />}
    </div>
  );
};
