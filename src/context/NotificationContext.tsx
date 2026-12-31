import { canOpen } from "../lib/pages";
import { can } from "../lib/permissions";
import { getLogo } from "../lib/branding";
import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { get, set } from 'idb-keyval';
import { useRealtime } from '../hooks/useRealtime';
import { useAuth } from './AuthContext';
import { useLanguage } from '../hooks/useLanguage';
import { getProductName } from '../lib/productUtils';
import { vibrateConfirm } from '../lib/haptics';

interface Notification {
  id: string;
  type: 'order_ready' | 'low_stock' | 'change_request' | 'pending_order' | 'hub_message' | 'production_batch' | 'waste_recorded' | 'info';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  link?: string;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  clearAll: () => void;
  requestPermission: () => Promise<boolean>;
  notificationPermission: NotificationPermission;
  /** This person's choice on this device */
  alertsOn: boolean;
  setAlertsOn: (on: boolean) => void;
  showNotification: (title: string, body: string, type?: string, link?: string) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const PROCESSED_IDS_KEY='processed_'+user?.id
  const { language, t } = useLanguage();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  // The person whose seen alerts are loaded. The provider outlives sign-in and sign-out.
  const [readyFor, setReadyFor] = useState<string>();
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const alertsKey = 'alerts_off_' + user?.id;
  const [, redraw] = useState(0);
  const alertsOff = localStorage.getItem(alertsKey) === '1';
  const setAlertsOn = (on: boolean) => {
    if (on) localStorage.removeItem(alertsKey);
    else localStorage.setItem(alertsKey, '1');
    redraw((n) => n + 1);
    if (!on) {
      setNotifications([]);
      setActiveToast(null);
    } else if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      void requestPermission();
    }
  };
  const [activeToast, setActiveToast] = useState<{ title: string, body: string, icon: string } | null>(null);

  // Realtime Data
  const orders = useRealtime<any[]>('pending_orders') || [];
  const menu = useRealtime<any[]>('product_menu') || [];
  const messages = useRealtime<any[]>('hub_messages') || [];
  const pendingBatches = useRealtime<any[]>('pending_batches') || [];
  const confirmedProduction = useRealtime<any[]>('confirmed_production') || [];
  const waste = useRealtime<any[]>('waste_records') || [];

  // 1. Initial Load from Persistence — load processedIds FIRST so we don't
  //    re-alert for events the user already saw in a previous session.
  useEffect(() => {
    let current = true;
    processedIdsRef.current = new Set();
    setNotifications([]);
    setActiveToast(null);
    if (user?.id)
      void get<string[]>(PROCESSED_IDS_KEY).catch(() => undefined).then((saved) => {
        if (!current) return;
        processedIdsRef.current = new Set(saved);
        setReadyFor(user.id);
      });
    return () => { current = false; };
  }, [user?.id]);

  // 3. Browser Notification Helper
  const showBrowserNotification = (title: string, body: string, icon = getLogo()) => {
    if (!alertsOff && typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
      try {
        new Notification(title, { body, icon });
      } catch (e) {
        console.error('Browser notification failed', e);
      }
    }
  };

  const showNotification = (title: string, body: string, type: string = 'info', link?: string) => {
    if (alertsOff) return;
    // 1. Browser Native Notification
    showBrowserNotification(title, body);

    // 2. In-App Toast
    setActiveToast({ title, body, icon: getLogo() });
    vibrateConfirm();
    setTimeout(() => setActiveToast(null), 5000);

    // 3. Add to History
    setNotifications(prev => [{
      id: `realtime-${Date.now()}`,
      type: (type === 'info' ? 'pending_order' : type) as any,
      title,
      message: body,
      timestamp: new Date().toISOString(),
      read: false,
      link
    }, ...prev].slice(0, 50));
  };

  const requestPermission = async () => {
    if (!('Notification' in window)) return false;
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    return permission === 'granted';
  };

  // 4. Processing Hooks (to detect NEW items)
  // We use a Ref to track IDs we've already alerted on during this session
  const processedIdsRef = useRef<Set<string>>(new Set());

  // Helper: persist processedIds whenever it changes
  const saveProcessedIds = () => {
    set(PROCESSED_IDS_KEY, Array.from(processedIdsRef.current));
  };

  useEffect(() => {
    if (!user || readyFor !== user.id) return;

    const newAlerts: Notification[] = [];
    const processedIds = processedIdsRef.current;

    // --- A. Ready Orders (Sales/Owner) ---
    if (can(user,'orders.complete')) {
      orders.filter(o => o.status === 'Ready').forEach(o => {
        const alertId = `ready-${o.id}`;
        if (!processedIds.has(alertId)) {
          newAlerts.push({
            id: `${alertId}-${Date.now()}`,
            type: 'order_ready',
            title: t('orderReady') || 'Order Ready',
            message: `${o.customer_name}: ${o.product_bundle || o.product_type}`,
            timestamp: new Date().toISOString(),
            read: false,
            link: '/orders'
          });
          processedIds.add(alertId);
          saveProcessedIds();
          showBrowserNotification(t('orderReady') || 'Order Ready', `${o.customer_name}'s order is ready!`);
        }
      });
    }

    // --- B. New Pending Orders (Baker / Owner) ---
    if (can(user,'orders.prepare')) {
      orders.filter(o => (o.status === 'Received' || o.status === 'Pending Approval') && o.created_by !== user.id).forEach(o => {
        const alertId = `neworder-${o.id}`;
        if (!processedIds.has(alertId)) {
          newAlerts.push({
            id: `${alertId}-${Date.now()}`,
            type: 'pending_order',
            title: t('newOrder') || 'New Order',
            message: `${o.customer_name}: ${o.product_bundle || o.product_type}`,
            timestamp: new Date().toISOString(),
            read: false,
            link: '/orders'
          });
          processedIds.add(alertId);
          saveProcessedIds();
          showBrowserNotification(t('newOrder') || 'New Order', 'You have a new booking to handle!');
        }
      });
    }

    // --- C. DailyHub Messages (All) ---
    if (canOpen(user,'dailyhub')) messages.forEach(m => {
      const alertId = `msg-${m.id}`;
      // Don't notify for our own messages
      if (m.sender_id !== user.id && !processedIds.has(alertId)) {
        newAlerts.push({
          id: `${alertId}-${Date.now()}`,
          type: 'hub_message',
          title: 'DailyHub',
          message: `${m.sender_name}: ${m.message}`,
          timestamp: m.created_at,
          read: false,
          link: '/dailyhub'
        });
        processedIds.add(alertId);
        saveProcessedIds();
        showBrowserNotification('DailyHub', `${m.sender_name}: ${m.message}`);
      }
    });

    // --- D. New Production Batches ---
    if (can(user,'batches.review')) {
      pendingBatches.forEach(b => {
        const alertId = `batch-${b.id}`;
        if (b.submitted_by !== user.id && !processedIds.has(alertId)) {
          newAlerts.push({
            id: `${alertId}-${Date.now()}`,
            type: 'production_batch',
            title: '🍞 New Production Batch',
            message: `${b.product_type} (${b.qty} units) started by Baker`,
            timestamp: b.created_at,
            read: false,
            link: '/dashboard'
          });
          processedIds.add(alertId);
          saveProcessedIds();
          showBrowserNotification('New Production Batch', `${b.product_type} started!`);
        }
      });
    }

    // --- E. New Waste Records (Owner) ---
    if (canOpen(user,'waste') && (user.role === 'Owner' || user.role === 'Manager')) {
      waste.forEach(w => {
        const alertId = `waste-${w.id}`;
        if (w.recorded_by !== user.id && !processedIds.has(alertId)) {
          newAlerts.push({
            id: `${alertId}-${Date.now()}`,
            type: 'waste_recorded',
            title: '⚠️ New Waste Entry',
            message: `${w.product_type} (${w.qty} units) recorded`,
            timestamp: w.created_at,
            read: false,
            link: '/waste'
          });
          processedIds.add(alertId);
          saveProcessedIds();
          showBrowserNotification('New Waste Entry', `${w.product_type} marked as waste.`);
        }
      });
    }

    // --- F. Low Stock Alerts (Owner/Sales) ---
    if (canOpen(user,'stock') && user.role !== 'Baker') {
       const stockMap: Record<string, number> = {};
       confirmedProduction.forEach(b => {
         stockMap[b.product_type] = (stockMap[b.product_type] || 0) + b.qty;
       });

       menu.forEach(item => {
         const currentStock = stockMap[item.name] || 0;
         if (item.min_stock > 0 && currentStock < item.min_stock) {
           const alertId = `low-${item.id}`;
           if (!processedIds.has(alertId)) {
              const prodName = getProductName(item, language);
              newAlerts.push({
                id: `${alertId}-${Date.now()}`,
                type: 'low_stock',
                title: t('lowStockAlert') || 'Low Stock Alert',
                message: `${prodName}: ${currentStock} units left`,
                timestamp: new Date().toISOString(),
                read: false,
                link: '/stock'
              });
              processedIds.add(alertId);
              saveProcessedIds();
           }
         } else {
            // Allow re-alerting if stock goes up and then back down
            processedIds.delete(`low-${item.id}`);
            saveProcessedIds();
         }
       });
    }

    // While off, events still count as seen, so switching on does not bring back old alerts.
    if (newAlerts.length > 0 && !alertsOff) {
      vibrateConfirm();
      setNotifications(prev => [...newAlerts, ...prev].slice(0, 50));
    }
  }, [orders, menu, confirmedProduction, messages, pendingBatches, waste, user, readyFor]);

  const markAsRead = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const clearAll = () => {
    setNotifications([]);

  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      markAsRead,
      clearAll,
      requestPermission,
      notificationPermission,
      alertsOn: !alertsOff,
      setAlertsOn,
      showNotification
    }}>
      {children}
      {activeToast && (
        <div
          className="fixed top-2 left-0 right-0 z-notification-toast px-4 pointer-events-none flex justify-center animate-slide-in-top"
          onClick={() => setActiveToast(null)}
        >
          <div className="w-full max-w-sm glass-dark rounded-2xl p-4 shadow-2xl border border-primary/20 flex items-center gap-4 pointer-events-auto cursor-pointer active:scale-95 transition-transform backdrop-blur-xl">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
              <img src={activeToast.icon} alt="" className="w-8 h-8 object-contain" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-white font-extrabold text-sm truncate">{activeToast.title}</p>
              <p className="text-slate-300 text-xs font-medium line-clamp-1">{activeToast.body}</p>
            </div>
            <button className="text-slate-500 hover:text-white transition-colors">
              <span className="material-symbols-outlined text-xl">close</span>
            </button>
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
