import type { TaskPriority, TaskStatus } from "@/types";

interface PriorityBadgeProps {
  priority: TaskPriority;
  size?: "sm" | "md";
}

const priorityConfig = {
  High: { label: "High", className: "bg-red-100 text-red-600" },
  Medium: { label: "Medium", className: "bg-orange-100 text-orange-600" },
  Low: { label: "Low", className: "bg-green-100 text-green-700" },
};

export function PriorityBadge({ priority, size = "sm" }: PriorityBadgeProps) {
  const config = priorityConfig[priority];
  return (
    <span
      className={`inline-flex items-center rounded-md font-medium ${config.className} ${
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm"
      }`}
    >
      {config.label}
    </span>
  );
}

interface StatusBadgeProps {
  status: TaskStatus;
  size?: "sm" | "md";
}

const statusConfig: Record<TaskStatus, { label: string; className: string }> = {
  "Todo": { label: "Todo", className: "bg-gray-100 text-gray-600" },
  "In Progress": { label: "In progress", className: "bg-primary/10 text-primary" },
  "Review": { label: "Review", className: "bg-orange-100 text-orange-600" },
  "Completed": { label: "Completed", className: "bg-green-100 text-green-700" },
  "Blocked": { label: "Blocked", className: "bg-red-100 text-red-600" },
  "Done": { label: "Done", className: "bg-green-100 text-green-700" },
};

export function StatusBadge({ status, size = "sm" }: StatusBadgeProps) {
  const config = statusConfig[status];
  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${config.className} ${
        size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-sm"
      }`}
    >
      {config.label}
    </span>
  );
}
