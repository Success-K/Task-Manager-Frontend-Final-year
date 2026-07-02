// ============================================================
// TaskManager - TypeScript Types derived from ER Diagram
// ============================================================

export type UserRole = "Admin" | "Manager" | "Employee";
export type TaskPriority = "High" | "Medium" | "Low";
export type TaskStatus = "Todo" | "In Progress" | "Review" | "Completed" | "Blocked" | "Done";
export type NotificationType = "task_completed" | "due_date" | "new_comment" | "task_assigned" | "status_change";
export type ActivityActionType = "status_change" | "priority_change" | "assignee_change" | "comment_added" | "attachment_added";

// ---- User ----
export interface User {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  password?: string;
  role: UserRole;
  profileImage?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  // UI helpers
  title?: string;
  departmentId?: string;
  department?: { departmentId: string; name: string };
}

// ---- Workspace ----
export interface Department {
  departmentId: string;
  name: string;
  description?: string;
  // createdBy: string;
  createdAt?: string;
  updatedAt?: string;
  Users?: User[];
}

// ---- Task ----
export interface Task {
  taskId: string;
  departmentId: string;
  columnId: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string;
  hasVoiceNote: boolean;
  voiceNoteUrl?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  // Relations (populated)
  assignees?: User[];
  comments?: Comment[];
  attachments?: Attachment[];
  reactions?: Reaction[];
  activities?: TaskActivity[];
}

// ---- TaskMember ----
export interface TaskMember {
  id: string;
  taskId: string;
  userId: string;
  assignedAt: string;
}

// ---- Comment ----
export interface Comment {
  commentId: string;
  taskId: string;
  userId: string;
  content: string;
  createdAt: string;
  // Populated
  user?: User;
  reactions?: Reaction[];
}

// ---- Reaction ----
export interface Reaction {
  reactionId: string;
  emoji: string;
  userId: string;
  taskId?: string;
  commentId?: string;
  createdAt: string;
}

// ---- Notification ----
export interface Notification {
  notificationId: string;
  recipientId: string;
  senderId: string;
  taskId?: string;
  type: NotificationType;
  message: string;
  isRead: boolean;
  createdAt: string;
  // Populated
  sender?: User;
  task?: Task;
}

// ---- TaskActivity ----
export interface TaskActivity {
  activityId: string;
  taskId: string;
  changedBy: string;
  actionType: ActivityActionType;
  oldValue?: string;
  newValue?: string;
  createdAt: string;
  // Populated
  changedByUser?: User;
}

// ---- Attachment ----
export interface Attachment {
  attachmentId: string;
  taskId: string;
  name: string;
  url: string;
  size?: number;
  type?: string;
  uploadedBy: string;
  createdAt: string;
}

// ---- Auth ----
export interface AuthState {
  currentUser: User | null;
  isAuthenticated: boolean;
}

// ---- Kanban ----
export interface KanbanColumn {
  id: TaskStatus;
  title: string;
  color: string;
  bgColor: string;
  tasks: Task[];
}

// ---- Filters ----
export interface TaskFilters {
  search: string;
  priority?: TaskPriority | "All";
  status?: TaskStatus | "All";
  assignee?: string;
}
