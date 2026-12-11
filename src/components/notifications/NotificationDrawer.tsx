import React from 'react';
import { useNcm } from '../../context/NcmContext';
import {
  Bell,
  X,
  AlertTriangle,
  Clock,
  ArrowRight,
} from 'lucide-react';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToWorkflow: (ncrId: string) => void;
  onNavigateToSignoff: (ncrId: string) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  onNavigateToWorkflow,
  onNavigateToSignoff,
}) => {
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    clearAllNotifications,
    currentUser,
  } = useNcm();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/60 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col h-full text-slate-900 dark:text-slate-100">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-amber-500 dark:text-amber-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Quality & Shopfloor Alerts
            </h3>
            {unreadNotificationsCount > 0 && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-600 text-white font-bold">
                {unreadNotificationsCount} Unread
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearAllNotifications}
              title="Mark all as read"
              className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white p-1 rounded"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white p-1 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Notification List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {notifications.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 font-mono">
              No recent notifications logged.
            </div>
          ) : (
            notifications.map(notif => (
              <div
                key={notif.id}
                onClick={() => markNotificationAsRead(notif.id)}
                className={`p-3 rounded border transition-all text-xs space-y-1.5 cursor-pointer ${
                  notif.isRead
                    ? 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800/80 text-slate-500 dark:text-slate-400'
                    : notif.severity === 'Critical'
                    ? 'bg-red-50/70 dark:bg-red-500/10 border-red-300 dark:border-red-500/30 text-slate-800 dark:text-slate-200'
                    : 'bg-amber-50/60 dark:bg-slate-800/80 border-amber-300 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="flex items-center gap-1.5 font-bold">
                    {notif.actionType === 'category_sla_breach' ? (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                        <span className="text-red-600 dark:text-red-400">
                          CATEGORY SLA BREACH ({notif.breachedThresholdHours}h LIMIT)
                        </span>
                      </>
                    ) : notif.severity === 'Critical' ? (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                        <span className="text-red-600 dark:text-red-400">CRITICAL ALERT</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        <span className="text-amber-600 dark:text-amber-400">WARNING ALERT</span>
                      </>
                    )}
                  </span>

                  <span className="text-slate-400 dark:text-slate-500">
                    {new Date(notif.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <h4 className="font-bold text-slate-900 dark:text-white leading-tight">
                  {notif.title}
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed font-sans">
                  {notif.message}
                </p>

                <div className="pt-1.5 flex items-center justify-between border-t border-slate-200 dark:border-slate-800/60">
                  <span className="font-mono text-[10px] text-slate-500">
                    NCR: {notif.ncrId}
                  </span>
                  {notif.actionType === 'sign_off' ? (
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        markNotificationAsRead(notif.id);
                        onClose();
                        onNavigateToSignoff(notif.ncrId);
                      }}
                      className="flex items-center gap-1 text-[11px] font-mono font-bold text-amber-600 dark:text-amber-400 hover:underline"
                    >
                      <span>Sign-Off Terminal</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        markNotificationAsRead(notif.id);
                        onClose();
                        onNavigateToWorkflow(notif.ncrId);
                      }}
                      className="flex items-center gap-1 text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      <span>
                        {notif.actionType === 'category_sla_breach'
                          ? 'Review SLA Breach'
                          : 'Inspect & Review'}
                      </span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-500 text-center">
          Active Role: <strong className="text-slate-800 dark:text-slate-300">{currentUser.roleTitle}</strong>
        </div>
      </div>
    </div>
  );
};
