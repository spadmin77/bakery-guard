import React, { useState } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { useLanguage } from '../hooks/useLanguage';
import { vibrateShort } from '../lib/haptics';
import { useNavigate } from 'react-router-dom';

export const NotificationButton: React.FC = () => {
  const { notifications, unreadCount, markAsRead, clearAll, alertsOn } = useNotifications();
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  const handleToggle = () => {
    vibrateShort();
    setIsOpen(!isOpen);
  };

  const handleNotificationClick = (n: any) => {
    markAsRead(n.id);
    setIsOpen(false);
    if (n.link) navigate(n.link);
  };

  return (
    <div className="relative">
      <button
        aria-label={t('notifications')} aria-expanded={isOpen} onClick={handleToggle}
        className="p-2 sm:p-3 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-primary/10 hover:text-primary transition-all relative"
      >
        <span className="material-symbols-outlined text-xl sm:text-2xl">{alertsOn ? "notifications" : "notifications_off"}</span>
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white dark:border-slate-900 shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-4 w-[280px] sm:w-80 max-h-[480px] max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 z-notification-dropdown overflow-hidden flex flex-col premium-shadow">
          <div className="p-5 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/30">
            <h3 className="font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-xl">notifications</span>
              {t('notifications')}
            </h3>
            {notifications.length > 0 && (
              <button
                onClick={(e) => { e.stopPropagation(); vibrateShort(); clearAll(); }}
                className="text-[10px] font-black text-primary uppercase tracking-widest hover:underline"
              >
                {t('markAllAsRead') || 'Mark all as read'}
              </button>
            )}
          </div>

          <div className="overflow-y-auto flex-1 custom-scrollbar">
            {notifications.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                <span className="material-symbols-outlined text-5xl opacity-20 mb-3 block">notifications_off</span>
                <p className="text-sm font-bold">{alertsOn ? t('noNotifications') : t('notificationsOff')}</p>
                {!alertsOn && (
                  <button type="button" className="text-button mt-2" onClick={() => { setIsOpen(false); navigate('/settings'); }}>
                    {t('settings')}
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-50 dark:divide-slate-800/50">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => handleNotificationClick(n)}
                    className={`p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors flex gap-3 ${!n.read ? 'bg-primary/5' : ''}`}
                  >
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0
                      ${n.type === 'order_ready' ? 'bg-green-100 text-green-600 dark:bg-green-500/20 dark:text-green-400' :
                        n.type === 'low_stock' ? 'bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400' :
                        n.type === 'hub_message' ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary' :
                        'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400'}
                    `}>
                      <span className="material-symbols-outlined text-xl">
                        {n.type === 'order_ready' ? 'check_circle' :
                         n.type === 'low_stock' ? 'warning' :
                         n.type === 'hub_message' ? 'forum' :
                         'pending_actions'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-extrabold text-slate-900 dark:text-slate-100 text-xs truncate">{n.title}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold leading-relaxed line-clamp-2">{n.message}</p>
                      <p className="text-[9px] text-slate-400 mt-1 uppercase tracking-tighter">
                        {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); vibrateShort(); markAsRead(n.id); }}
                      className="p-2 text-slate-300 hover:text-primary transition-colors"
                      title={t('markAsRead') || 'Mark as read'}
                    >
                      <span className="material-symbols-outlined text-lg">check_circle</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {notifications.length > 0 && (
            <div className="p-3 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-50 dark:border-slate-800 text-center">
              <button
                onClick={() => { vibrateShort(); setIsOpen(false); }}
                className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-primary transition-colors"
              >
                {t('close')}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Overlay to close when clicking outside */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[-1]"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};
