import { lazy, type ComponentType } from "react";

function page<T extends ComponentType>(load: () => Promise<{ default: T }>) {
  return Object.assign(lazy(load), { preload: load });
}

// Import Pages
export const Dashboard = page(() =>
  import("./pages/Owner/Dashboard").then((m) => ({ default: m.Dashboard })),
);
export const Permissions = page(() => import("./pages/Owner/Permissions").then(m=>({default:m.Permissions})));
export const Staff = page(() =>
  import("./pages/Owner/Staff").then((m) => ({ default: m.Staff })),
);
export const CashFlow = page(() =>
  import("./pages/Sales/CashFlow").then((m) => ({ default: m.CashFlow })),
);
export const Store = page(() =>
  import("./pages/Baker/Store").then((m) => ({ default: m.Store })),
);
export const Production = page(() =>
  import("./pages/Baker/Production").then((m) => ({ default: m.Production })),
);
export const PendingOrders = page(() =>
  import("./pages/Sales/PendingOrders").then((m) => ({
    default: m.PendingOrders,
  })),
);
export const Expenses = page(() =>
  import("./pages/Sales/Expenses").then((m) => ({ default: m.Expenses })),
);
export const ProductionList = page(() =>
  import("./pages/Sales/ProductionList").then((m) => ({
    default: m.ProductionList,
  })),
);
export const Financials = page(() =>
  import("./pages/Owner/Financials").then((m) => ({ default: m.Financials })),
);
export const Products = page(() =>
  import("./pages/Owner/Products").then((m) => ({ default: m.Products })),
);
export const BakerDashboard = page(() =>
  import("./pages/Baker/BakerDashboard").then((m) => ({
    default: m.BakerDashboard,
  })),
);
export const SalesDashboard = page(() =>
  import("./pages/Sales/SalesDashboard").then((m) => ({
    default: m.SalesDashboard,
  })),
);

export const Waste = page(() =>
  import("./pages/Baker/Waste").then((m) => ({ default: m.Waste })),
);
export const ProductionTargets = page(() =>
  import("./pages/Owner/ProductionTargets").then((m) => ({
    default: m.ProductionTargets,
  })),
);
export const DailyHub = page(() =>
  import("./pages/Shared/DailyHub").then((m) => ({ default: m.DailyHub })),
);

const routes: Record<string, { preload: () => Promise<unknown> }> = {
  products: Products,
  orders: PendingOrders,
  targets: ProductionTargets,
  inventory: Store,
  stock: ProductionList,
  production: Production,
  cashier: CashFlow,
  expenses: Expenses,
  waste: Waste,
  financials: Financials,
  staff: Staff,
  permissions: Permissions,
  dailyhub: DailyHub,
};

export function preloadPage(path: string) {
  // Navigation will retry normally if the speculative download fails.
  void routes[path]?.preload().catch(() => {});
}
