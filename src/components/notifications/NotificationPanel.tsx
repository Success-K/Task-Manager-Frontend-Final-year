import { useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle, Clock, MessageCircle, UserPlus, AlertCircle } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import type { Notification, NotificationType } from "@/types";
import { formatDistanceToNow } from "date-fns";

const notificationIcons: Record<NotificationType, { icon: typeof CheckCircle; color: string }> = {
  task_completed: { icon: CheckCircle, color: "text-green-500" },
  due_date: { icon: Clock, color: "text-orange-500" },
  new_comment: { icon: MessageCircle, color: "text-blue-500" },
  task_assigned: { icon: UserPlus, color: "text-primary" },
  status_change: { icon: AlertCircle, color: "text-primary" },
};

interface NotificationItemProps {
  notification: Notification;
  onMarkRead: (id: string) => void;
  onClose: (id: string) => void;
}

function NotificationItem({ notification, onMarkRead, onClose }: NotificationItemProps) {
  const { icon: Icon, color } = notificationIcons[notification.type] || { icon: AlertCircle, color: "text-primary" };

  return (
    <motion.div
      initial={{ opacity: 0, x: 10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      className={`p-3 rounded-lg border relative ${notification.isRead ? "bg-card border-border" : "bg-primary/5 border-primary/20"}`}
    >
      <button
        onClick={() => onClose(notification.notificationId)}
        className="absolute top-2 right-2 text-muted-foreground hover:text-foreground"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      <div className="flex gap-3 pr-5">
        <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${color}`} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground leading-tight">
            {notification.type === "task_completed" && "Task Completed"}
            {notification.type === "due_date" && "Due Date Approaching"}
            {notification.type === "new_comment" && "New Comment"}
            {notification.type === "task_assigned" && "Task Assigned"}
            {notification.type === "status_change" && "Status Changed"}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{notification.message}</p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
            </span>
            {!notification.isRead && (
              <button
                onClick={() => onMarkRead(notification.notificationId)}
                className="text-xs font-medium text-primary hover:text-primary-dark transition-colors"
              >
                Mark as read
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function NotificationPanel() {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setNotificationPanelOpen,
  } = useAppStore();

  const panelRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter(n => !n.isRead).length;

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setNotificationPanelOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [setNotificationPanelOpen]);

  const handleClose = (id: string) => {
    markNotificationRead(id);
  };

  return (
    <motion.div
      ref={panelRef}
      initial={{ opacity: 0, y: -10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ duration: 0.15 }}
      className="absolute right-0 top-full mt-2 w-80 bg-card rounded-xl border border-border shadow-xl z-50 overflow-hidden"
    >
      {/* Header */}
      <div className="primary-gradient px-4 py-3 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-primary-foreground text-sm">Notifications</h3>
          <p className="text-primary-foreground/70 text-xs">
            {unreadCount > 0 ? `You have ${unreadCount} unread notifications` : "All caught up!"}
          </p>
        </div>
        <button
          onClick={markAllNotificationsRead}
          className="text-xs text-primary-foreground/80 hover:text-primary-foreground font-medium transition-colors"
        >
          Mark all as read
        </button>
      </div>

      {/* List */}
      <div className="max-h-96 overflow-y-auto scrollbar-thin p-3 space-y-2">
        <AnimatePresence>
          {notifications.length === 0 ? (
            <p className="text-center text-muted-foreground text-sm py-8">No notifications</p>
          ) : (
            notifications.map(notification => (
              <NotificationItem
                key={notification.notificationId}
                notification={notification}
                onMarkRead={markNotificationRead}
                onClose={handleClose}
              />
            ))
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
