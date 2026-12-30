import { BusinessLogo } from "./BusinessLogo";
import { preloadPage } from "../pages";
import { useRef, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../hooks/useLanguage";
export function Sidebar() {
  const { user, logout } = useAuth();
  const { language, t } = useLanguage();
  const modal = useRef<HTMLDialogElement>(null);
  const location = useLocation();
  useEffect(() => {
    modal.current?.close();
    window.scrollTo(0, 0);
  }, [location.pathname]);
  if (!user) return null;
  const owner = user.role === "Owner",
    operator = owner || user.role === "Manager",
    baker = user.role === "Baker";
  const home = ["dashboard", "grid_view", t("dashboard")];
  const orders = ["orders", "shopping_bag", t("orders")];
  const waste = ["waste", "delete_sweep", t("waste")];
  const stock = ["stock", "inventory_2", t("stock")];
  const catalog = ["products", "bakery_dining", t("products")];
  const primary = operator
    ? [
        home,
        orders,
        catalog,
        ["targets", "track_changes", t("productionTargets")],
      ]
    : baker
      ? [home, ["production", "bakery_dining", t("production")], orders, waste]
      : [home, ["cashier", "point_of_sale", t("pointOfSale")], orders, stock];
  const secondary = operator
    ? [
        ["inventory", "storefront", t("inventory")],
        stock,
        ["production", "oven", t("production")],
        ["cashier", "point_of_sale", t("pointOfSale")],
        ["expenses", "payments", t("expenses")],
        waste,
        ["financials", "receipt_long", t("financials")],
        ...(owner ? [["staff", "group", t("staff")]] : []),
      ]
    : baker
      ? [catalog, ["inventory", "storefront", t("inventory")], stock]
      : [waste, ["expenses", "receipt_long", t("expenses")]];
  const tools = [
    ["dailyhub", "forum", t("dailyHub")],
    ["settings", "settings", t("settings")],
  ];
  const more =
    language === "am" ? "ተጨማሪ" : language === "om" ? "Dabalata" : "More";
  const compact = (path: string, label: string) => {
    if (path === "dashboard")
      return language === "en" ? "Home" : language === "am" ? "ዋና" : "Mana";
    if (path === "targets" && language === "am") return "ግቦች";
    if (path === "production")
      return language === "en" ? "Bake" : language === "am" ? "ምርት" : "Omishi";
    return label;
  };
  const link = ([path, icon, label]: string[]) => (
    <NavLink
      key={path}
      to={"/" + path}
      onPointerEnter={() => preloadPage(path)}
      onFocus={() => preloadPage(path)}
      onTouchStart={() => preloadPage(path)}
      onClick={() => modal.current?.close()}
      title={label}
    >
      <span className="material-symbols-outlined" aria-hidden>
        {icon}
      </span>
      <span>{label}</span>
    </NavLink>
  );
  const exit = (
    <button className="signout" onClick={logout}>
      <span className="material-symbols-outlined" aria-hidden>
        logout
      </span>
      {t("logout")}
    </button>
  );
  return (
    <>
      <aside className="rail">
        <div className="brand">
          <BusinessLogo />
          <strong>{t("bakeryGuard")}</strong>
        </div>
        <nav>
          {primary.map(link)}
          {secondary.map(link)}
          <div className="rail-tools">{tools.map(link)}</div>
        </nav>
        <div className="identity">
          <NavLink to="/settings">
            {user.avatar_url ? (
              <img src={user.avatar_url} alt="" />
            ) : (
              <b>{user.name.trim()[0]?.toUpperCase()}</b>
            )}
            <div>
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </div>
          </NavLink>
          {exit}
        </div>
      </aside>
      <nav className="dock">
        {primary.map(([path, icon, label]) =>
          link([path, icon, compact(path, label)]),
        )}
        <button
          aria-haspopup="dialog"
          className={
            [...secondary, ...tools].some(
              ([path]) => location.pathname === "/" + path,
            )
              ? "active"
              : ""
          }
          onClick={() => modal.current?.showModal()}
        >
          <span className="material-symbols-outlined" aria-hidden>
            more_horiz
          </span>
          {more}
        </button>
      </nav>
      <dialog
        ref={modal}
        className="menu-sheet"
        aria-label={more}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div>
          <div className="brand">
            <BusinessLogo />
            <strong>{user.name}</strong>
            <button
              onClick={() => modal.current?.close()}
              aria-label={t("cancel")}
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <nav>
            {secondary.map(link)}
            {tools.map(link)}
          </nav>
          {exit}
        </div>
      </dialog>
    </>
  );
}
