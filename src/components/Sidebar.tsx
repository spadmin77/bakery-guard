import { canOpen, pages, pageNames, type Page } from "../lib/pages";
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
  const preferred: Page[] = user.role === "Baker" ? ["production","orders","waste","products","inventory","stock"]
    : user.role === "Salesperson" ? ["cashier","orders","stock","waste","expenses"] : [];
  const item = (key: Page) => [key, pages[key][0], t(pages[key][1])];
  const items = [...new Set([...preferred, ...pageNames])]
    .filter(key => key !== "dailyhub" && canOpen(user,key)).map(item);
  const primary = [["dashboard","grid_view",t("dashboard")], ...items.slice(0,3)];
  const secondary = items.slice(3);
  if (canOpen(user,"staff")) secondary.push(["staff","group",t("staff")]);
  if (canOpen(user,"permissions")) secondary.push(["permissions","admin_panel_settings",t("permissions")]);
  const tools = [
    ...(canOpen(user,"dailyhub") ? [item("dailyhub")] : []),
    ["settings", "settings", t("settings")],
  ];
  // The desktop rail groups pages by the job they belong to.
  const all = [...primary, ...secondary];
  const groups = [
    { label: "", paths: ["dashboard"] },
    { label: t("navDaily"), paths: ["cashier", "orders", "production", "waste", "expenses"] },
    { label: t("navStock"), paths: ["stock", "inventory", "products", "targets"] },
    { label: t("management"), paths: ["financials", "staff", "permissions"] },
  ]
    .map(({ label, paths }) => ({
      label,
      links: paths.flatMap((path) => all.filter(([key]) => key === path)),
    }))
    .filter(({ links }) => links.length);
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
          {groups.map(({ label, links }) => (
            <div className="rail-group" key={label}>
              {label && <p>{label}</p>}
              {links.map(link)}
            </div>
          ))}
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
      <nav className="dock" style={{gridTemplateColumns: "repeat("+(primary.length+1)+",minmax(0,1fr))"}}>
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
