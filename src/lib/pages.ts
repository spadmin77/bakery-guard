import type { User } from "../context/AuthContext";
import type { TranslationContent } from "../translations";

export const pages = {
  orders: ["shopping_bag", "orders"],
  products: ["bakery_dining", "products"],
  targets: ["track_changes", "productionTargets"],
  inventory: ["storefront", "inventory"],
  stock: ["inventory_2", "stock"],
  production: ["oven", "production"],
  cashier: ["point_of_sale", "pointOfSale"],
  expenses: ["payments", "expenses"],
  waste: ["delete_sweep", "waste"],
  financials: ["receipt_long", "financials"],
  dailyhub: ["forum", "dailyHub"],
} satisfies Record<string, [string, keyof TranslationContent]>;

export type Page = keyof typeof pages;
export const pageNames = Object.keys(pages) as Page[];
// Used for pre-upgrade installations. Migrated profiles carry their own list.
const defaults: Record<User["role"], Page[]> = {
  Owner: pageNames,
  Manager: pageNames,
  Baker: ["production","orders","waste","products","inventory","stock","dailyhub"],
  Salesperson: ["cashier","orders","stock","waste","expenses","dailyhub"],
};

export function canOpen(user: User | null, path: string) {
  if (!user) return false;
  if (path === "dashboard" || path === "settings") return true;
  if (path === "staff" || path === "permissions") return user.role === "Owner";
  return pageNames.includes(path as Page) &&
    (user.role === "Owner" || (user.page_access ?? defaults[user.role]).includes(path as Page));
}
