import { SyncStatus } from "./SyncStatus";
import React, { Suspense } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { Calculator } from './Calculator';
import { Sidebar } from './Sidebar';

import { useAuth } from '../context/AuthContext';

export const Layout: React.FC = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="layout">
        <main className="main-content center-content">
          <div className="skeleton-pulse w-16 h-16 rounded-full" />
        </main>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <SyncStatus />
        <Suspense fallback={
          <div className="skeleton-overlay">
            <div className="skeleton-pulse header-skeleton" />
            <div className="skeleton-pulse card-skeleton" />
            <div className="skeleton-pulse card-skeleton" />
            <div className="skeleton-pulse card-skeleton" />
          </div>
        }>
          <Outlet />
        </Suspense>
      </main>
      <Calculator />
    </div>
  );
};
