import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import { NotificationProvider } from "./context/NotificationContext";
import { Layout } from "./components/Layout";
import { RealtimeManager } from "./components/RealtimeManager";

import { Login } from "./pages/Login";

// Import Pages
const Dashboard = React.lazy(() =>
  import("./pages/Owner/Dashboard").then((m) => ({ default: m.Dashboard })),
);
const Staff = React.lazy(() =>
  import("./pages/Owner/Staff").then((m) => ({ default: m.Staff })),
);
const CashFlow = React.lazy(() =>
  import("./pages/Sales/CashFlow").then((m) => ({ default: m.CashFlow })),
);
const Store = React.lazy(() =>
  import("./pages/Baker/Store").then((m) => ({ default: m.Store })),
);
const Production = React.lazy(() =>
  import("./pages/Baker/Production").then((m) => ({ default: m.Production })),
);
const PendingOrders = React.lazy(() =>
  import("./pages/Sales/PendingOrders").then((m) => ({
    default: m.PendingOrders,
  })),
);
const Expenses = React.lazy(() =>
  import("./pages/Sales/Expenses").then((m) => ({ default: m.Expenses })),
);
const ProductionList = React.lazy(() =>
  import("./pages/Sales/ProductionList").then((m) => ({
    default: m.ProductionList,
  })),
);
const Financials = React.lazy(() =>
  import("./pages/Owner/Financials").then((m) => ({ default: m.Financials })),
);
const Products = React.lazy(() =>
  import("./pages/Owner/Products").then((m) => ({ default: m.Products })),
);
const BakerDashboard = React.lazy(() =>
  import("./pages/Baker/BakerDashboard").then((m) => ({
    default: m.BakerDashboard,
  })),
);
const SalesDashboard = React.lazy(() =>
  import("./pages/Sales/SalesDashboard").then((m) => ({
    default: m.SalesDashboard,
  })),
);
import { Settings } from "./pages/Settings";
const Waste = React.lazy(() =>
  import("./pages/Baker/Waste").then((m) => ({ default: m.Waste })),
);
const ProductionTargets = React.lazy(() =>
  import("./pages/Owner/ProductionTargets").then((m) => ({
    default: m.ProductionTargets,
  })),
);
const DailyHub = React.lazy(() =>
  import("./pages/Shared/DailyHub").then((m) => ({ default: m.DailyHub })),
);

// Maps each role to its landing page
const getRoleHome = () => {
  return "/dashboard";
};

// RBAC Route wrapper
const RoleRoute = ({
  element,
  allowedRoles,
}: {
  element: React.ReactNode;
  allowedRoles: string[];
}) => {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Navigate to="/login" replace />;
  // If user is not allowed on this route, send them to their own home page
  if (!allowedRoles.includes(user.role) && user.role !== "Owner") {
    return <Navigate to={getRoleHome()} replace />;
  }
  return <>{element}</>;
};

// Redirects to the appropriate home page for the logged-in user
const RoleRedirect: React.FC = () => {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getRoleHome()} replace />;
};

const DashboardWrapper: React.FC = () => {
  const { user } = useAuth();
  if (user?.role === "Baker") return <BakerDashboard />;
  if (user?.role === "Salesperson") return <SalesDashboard />;
  return <Dashboard />;
};

export const App: React.FC = () => {
  React.useEffect(() => {
    const media=window.matchMedia('(prefers-color-scheme: dark)')
 const apply=()=>{
  const setting=localStorage.getItem('theme')||'system'
  const dark=setting==='dark'||(setting==='system'&&media.matches)
  document.documentElement.classList.toggle('dark',dark)
  document.documentElement.classList.toggle('light',!dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#1b2a25':'#193f34')
 }
 apply()
 media.addEventListener('change',apply)
 window.addEventListener('themechange',apply)
 window.addEventListener('storage',apply)
 return ()=>{media.removeEventListener('change',apply);window.removeEventListener('themechange',apply);window.removeEventListener('storage',apply)}
 }, []);

  return (
    <>

      <AuthProvider>
        <LanguageProvider>
          <NotificationProvider>
            <RealtimeManager />
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/" element={<Layout />}>
                  <Route index element={<RoleRedirect />} />

                  {/* Owner & Shared Routes */}
                  {/* Shared Dashboard endpoint */}
                  <Route
                    path="dashboard"
                    element={
                      <RoleRoute
                        allowedRoles={["Owner", "Baker", "Salesperson"]}
                        element={<DashboardWrapper />}
                      />
                    }
                  />
                  <Route
                    path="financials"
                    element={
                      <RoleRoute
                        allowedRoles={["Owner"]}
                        element={<Financials />}
                      />
                    }
                  />
                  <Route
                    path="products"
                    element={
                      <RoleRoute
                        allowedRoles={["Owner", "Baker"]}
                        element={<Products />}
                      />
                    }
                  />
                  <Route
                    path="inventory"
                    element={
                      <RoleRoute allowedRoles={["Owner"]} element={<Store />} />
                    }
                  />
                  <Route
                    path="staff"
                    element={
                      <RoleRoute allowedRoles={["Owner"]} element={<Staff />} />
                    }
                  />
                  <Route
                    path="targets"
                    element={
                      <RoleRoute
                        allowedRoles={["Owner"]}
                        element={<ProductionTargets />}
                      />
                    }
                  />

                  {/* Sales & Baker Routes */}
                  <Route
                    path="cashier"
                    element={
                      <RoleRoute
                        allowedRoles={["Salesperson"]}
                        element={<CashFlow />}
                      />
                    }
                  />
                  <Route
                    path="store"
                    element={
                      <RoleRoute allowedRoles={["Baker"]} element={<Store />} />
                    }
                  />
                  <Route
                    path="production"
                    element={
                      <RoleRoute
                        allowedRoles={["Baker"]}
                        element={<Production />}
                      />
                    }
                  />
                  <Route
                    path="orders"
                    element={
                      <RoleRoute
                        allowedRoles={["Salesperson", "Baker"]}
                        element={<PendingOrders />}
                      />
                    }
                  />
                  <Route
                    path="waste"
                    element={
                      <RoleRoute
                        allowedRoles={["Owner", "Baker", "Salesperson"]}
                        element={<Waste />}
                      />
                    }
                  />
                  <Route
                    path="expenses"
                    element={
                      <RoleRoute
                        allowedRoles={["Salesperson"]}
                        element={<Expenses />}
                      />
                    }
                  />
                  <Route
                    path="sales/expenses"
                    element={
                      <RoleRoute
                        allowedRoles={["Salesperson"]}
                        element={<Expenses />}
                      />
                    }
                  />
                  <Route
                    path="sales/stock"
                    element={
                      <RoleRoute
                        allowedRoles={["Salesperson", "Baker"]}
                        element={<ProductionList />}
                      />
                    }
                  />
                  <Route path="stock" element={<ProductionList />} />
                  <Route
                    path="settings"
                    element={
                      <RoleRoute
                        allowedRoles={["Owner", "Baker", "Salesperson"]}
                        element={<Settings />}
                      />
                    }
                  />
                  <Route
                    path="dailyhub"
                    element={
                      <RoleRoute
                        allowedRoles={["Owner", "Baker", "Salesperson"]}
                        element={<DailyHub />}
                      />
                    }
                  />

                  <Route path="*" element={<RoleRedirect />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </NotificationProvider>
        </LanguageProvider>
      </AuthProvider>
    </>
  );
};

export default App;
