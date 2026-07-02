import { type ReactNode } from "react";
import type { User } from "@/types";

interface UserAvatarProps {
  user?: User;
  size?: "sm" | "md" | "lg";
  className?: string;
}

// Color palette for avatars
const avatarColors = [
  { bg: "#E879A6", text: "#fff" }, // pink
  { bg: "#7C3AED", text: "#fff" }, // purple
  { bg: "#2563EB", text: "#fff" }, // blue
  { bg: "#16A34A", text: "#fff" }, // green
  { bg: "#EA580C", text: "#fff" }, // orange
  { bg: "#DC2626", text: "#fff" }, // red
  { bg: "#0891B2", text: "#fff" }, // cyan
  { bg: "#9333EA", text: "#fff" }, // violet
];

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return avatarColors[Math.abs(hash) % avatarColors.length];
}

export function UserAvatar({ user, size = "md", className = "" }: UserAvatarProps) {
  console.log("user for comment..")
  const name = user ? `${user.firstName} ${user.lastName}` : "?";
  const initials = user
    ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
    : "?";
  const color = getAvatarColor(name);

  const sizes = {
    sm: "w-7 h-7 text-xs",
    md: "w-9 h-9 text-sm",
    lg: "w-12 h-12 text-base",
  };

  return (
    <div
      className={`${sizes[size]} rounded-full flex items-center justify-center font-semibold flex-shrink-0 ${className}`}
      style={{ backgroundColor: color.bg, color: color.text }}
      title={name}
    >
      {initials}
    </div>
  );
}

interface AvatarGroupProps {
  users: User[];
  max?: number;
  size?: "sm" | "md";
}

export function AvatarGroup({ users, max = 3, size = "sm" }: AvatarGroupProps) {
  const shown = users.slice(0, max);
  const extra = users.length - max;

  return (
    <div className="flex -space-x-2">
      {shown.map((user, i) => (
        <UserAvatar
          key={`${user.userId}-${i}`}
          user={user}
          size={size}
          className="ring-2 ring-card"
        />
      ))}
      {extra > 0 && (
        <div className={`${size === "sm" ? "w-7 h-7 text-xs" : "w-9 h-9 text-sm"} rounded-full bg-muted text-muted-foreground ring-2 ring-card flex items-center justify-center font-medium`}>
          +{extra}
        </div>
      )}
    </div>
  );
}
