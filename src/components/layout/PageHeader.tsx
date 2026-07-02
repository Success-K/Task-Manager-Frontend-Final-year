import { Bell } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { NotificationPanel } from "@/components/notifications/NotificationPanel";
import { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  customActions?: ReactNode;
  showFilters?: boolean;
  showSort?: boolean;
  tabs?: ReactNode;
}

export function PageHeader({ title, subtitle, actions, customActions, tabs }: PageHeaderProps) {
  const { notifications, isNotificationPanelOpen, setNotificationPanelOpen } = useAppStore();
  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{title}</h1>
          {subtitle && <p className="text-muted-foreground text-sm mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-3">
          {/* Notification Bell */}
          <div className="relative">
            <button
              onClick={() => setNotificationPanelOpen(!isNotificationPanelOpen)}
              className="relative p-2 rounded-lg border border-border bg-card hover:bg-secondary transition-colors"
            >
              <Bell className="w-5 h-5 text-muted-foreground" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground text-xs rounded-full flex items-center justify-center font-bold">
                  {unreadCount}
                </span>
              )}
            </button>
            {isNotificationPanelOpen && <NotificationPanel />}
          </div>

          {/* Custom actions (replaces filter/sort/add on Dashboard) */}
          {customActions}

          {/* Standard actions slot */}
          {actions}
        </div>
      </div>
      {tabs}
    </div>
  );
}
