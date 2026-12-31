import { canOpen } from "./lib/pages";
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import { NotificationProvider } from "./context/NotificationContext";
import { Layout } from "./components/Layout";
import { UpdateNotice } from "./components/UpdateNotice";
import { RealtimeManager } from "./components/RealtimeManager";

import { Login } from "./pages/Login";

import { Settings } from "./pages/Settings";
import {
  Dashboard,
  Staff,
  Permissions,
  CashFlow,
  Store,
  Production,
  PendingOrders,
  Expenses,
  ProductionList,
  Financials,
  Products,
  BakerDashboard,
  SalesDashboard,
  Waste,
  ProductionTargets,
  DailyHub,
} from "./pages";

// Maps each role to its landing page
const getRoleHome = () => {
  return "/dashboard";
};

// RBAC Route wrapper
const RoleRoute = ({
  element,
  page,
}: {
  element: React.ReactNode;
  page: string;
}) => {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Navigate to="/login" replace />;
  // If user is not allowed on this route, send them to their own home page
  if (!canOpen(user, page)) {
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
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const setting = localStorage.getItem("theme") || "light";
      const dark =
        setting === "dark" || (setting === "system" && media.matches);
      document.documentElement.classList.toggle("dark", dark);
      document.documentElement.classList.toggle("light", !dark);
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", dark ? "#1b2a25" : "#193f34");
    };
    apply();
    media.addEventListener("change", apply);
    window.addEventListener("themechange", apply);
    window.addEventListener("storage", apply);
    return () => {
      media.removeEventListener("change", apply);
      window.removeEventListener("themechange", apply);
      window.removeEventListener("storage", apply);
    };
  }, []);

  return (
    <>
      <AuthProvider>
        <LanguageProvider>
          <NotificationProvider>
            <RealtimeManager />
            <UpdateNotice />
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
                        page="dashboard"
                        element={<DashboardWrapper />}
                      />
                    }
                  />
                  <Route
                    path="financials"
                    element={
                      <RoleRoute
                        page="financials"
                        element={<Financials />}
                      />
                    }
                  />
                  <Route
                    path="products"
                    element={
                      <RoleRoute
                        page="products"
                        element={<Products />}
                      />
                    }
                  />
                  <Route
                    path="inventory"
                    element={
                      <RoleRoute
                        page="inventory"
                        element={<Store />}
                      />
                    }
                  />
                  <Route path="permissions" element={<RoleRoute page="permissions" element={<Permissions />} />} />
                  <Route
                    path="staff"
                    element={
                      <RoleRoute page="staff" element={<Staff />} />
                    }
                  />
                  <Route
                    path="targets"
                    element={
                      <RoleRoute
                        page="targets"
                        element={<ProductionTargets />}
                      />
                    }
                  />

                  {/* Sales & Baker Routes */}
                  <Route
                    path="cashier"
                    element={
                      <RoleRoute
                        page="cashier"
                        element={<CashFlow />}
                      />
                    }
                  />
                  <Route
                    path="store"
                    element={<Navigate to="/inventory" replace />}
                  />
                  <Route
                    path="production"
                    element={
                      <RoleRoute
                        page="production"
                        element={<Production />}
                      />
                    }
                  />
                  <Route
                    path="orders"
                    element={
                      <RoleRoute
                        page="orders"
                        element={<PendingOrders />}
                      />
                    }
                  />
                  <Route
                    path="waste"
                    element={
                      <RoleRoute
                        page="waste"
                        element={<Waste />}
                      />
                    }
                  />
                  <Route
                    path="expenses"
                    element={
                      <RoleRoute
                        page="expenses"
                        element={<Expenses />}
                      />
                    }
                  />
                  <Route
                    path="sales/expenses"
                    element={<Navigate to="/expenses" replace />}
                  />
                  <Route
                    path="sales/stock"
                    element={<Navigate to="/stock" replace />}
                  />
                  <Route path="stock" element={<RoleRoute page="stock" element={<ProductionList />} />} />
                  <Route
                    path="settings"
                    element={
                      <RoleRoute
                        page="settings"
                        element={<Settings />}
                      />
                    }
                  />
                  <Route
                    path="dailyhub"
                    element={
                      <RoleRoute
                        page="dailyhub"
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
