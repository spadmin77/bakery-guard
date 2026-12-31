import type { User } from "../context/AuthContext";
import type { TranslationContent } from "../translations";
import { can } from "./permissions";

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

export function canOpen(user: User | null, path: string) {
  if (!user) return false;
  if (path === "dashboard" || path === "settings") return true;
  if (path === "permissions") return user.role === "Owner";
  if (path === "staff") return can(user, "staff.manage");
  return pageNames.includes(path as Page) && can(user, path as Page);
}
