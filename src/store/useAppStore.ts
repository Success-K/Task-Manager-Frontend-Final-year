/* eslint-disable @typescript-eslint/no-explicit-any */
import { create } from "zustand";
import type { Task, User, Notification, TaskStatus, TaskPriority, Comment, UserRole, Department } from "@/types";
import { usersApi } from "@/api/users";
import { tasksApi } from "@/api/tasks";
import { notificationsApi } from "@/api/notifications";
import { authApi } from "@/api/auth";
import { mapBackendUserToFrontend, mapFrontendToBackendPayload } from "@/utils/userMapper";
import { departmentsApi } from "@/api/department";
import { commentsApi } from "@/api/comments";
import { attachmentsApi } from "@/api/attachments";

// interface Department {
//   departmentId: string;
//   name:string
//   createdAt?: string;
//   updatedAt?: string;
//   Users?: User[];
// }



// import { mockUsers } from "@/data/mockData";
/* --- commented out mock data imports ---
// import { mockTasks, mockNotifications } from "@/data/mockData";
*/




// Role helpers
export const isAdmin = (user: User) => user.role === "Admin";
export const isManager = (user: User) => user.role === "Manager";
export const isEmployee = (user: User) => user.role === "Employee";
export const isAdminOrManager = (user: User) => user.role === "Admin" || user.role === "Manager";
export const canAccessUsersPage = (user: User) => isAdminOrManager(user);
export const canAccessReportsPage = (user: User) => isAdminOrManager(user);
export const canDeleteTask = (user: User) => isAdminOrManager(user);
export const canDeleteUser = (user: User) => isAdmin(user);

// What roles can a user create?
export const getAllowedRolesToCreate = (user: User): UserRole[] => {
  if (isAdmin(user)) return ["Admin", "Manager", "Employee"];
  if (isManager(user)) return ["Manager", "Employee"];
  return [];
};

const WORKSPACES =  async () => {
  try {
    const res = await departmentsApi.getAll();
    const workspaces = res.data.departments || [];
    console.log("fetched workspaces in appstore...",workspaces)
    return workspaces;
  } catch (error) {
    console.error("Failed to fetch departments:", error);
  }
}
 
// What departments can a user assign?
export const getAllowedWorkspaces = async (user: User): Promise<any[]> => {
  if (isAdmin(user)) {
    const workspaces = await WORKSPACES();
    return workspaces.filter(w => w.name !== "All");
  }
  if (isManager(user)) return user.departmentId ? [user.departmentId] : [];
  return [];
};

// Default empty user for unauthenticated state
const emptyUser: User = {
  userId: "",
  firstName: "",
  lastName: "",
  email: "",
  department: { departmentId: "", name: "" },
  departmentId: "",
  role: "Employee",
  isActive: false,
  createdAt: "",
  updatedAt: "",
};

interface AppState {
  // Auth
  currentUser: User;
  isAuthenticated: boolean;
  isLoading: boolean;

  // Tasks
  tasks: Task[];
  selectedTask: Task | null;
  isTaskDetailOpen: boolean;

  // Users
  users: User[];

  // Notifications
  notifications: Notification[];

  // Workspace
  activeWorkspace: string;
  workspaces: Department[];

  // Department filter (Admin/Manager only)
  activeDepartmentFilter: string;

  // UI
  globalSearch: string;
  isNotificationPanelOpen: boolean;

  // Actions - Auth
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;

  // Actions - Data fetching
  fetchUsers: () => Promise<void>;
  fetchTasks: () => Promise<void>;
  fetchDepartments: () => Promise<void>;
  fetchNotifications: () => Promise<void>;
  fetchAllData: () => Promise<void>;

  // Actions - Tasks
  setSelectedTask: (task: Task | null) => void;
  setTaskDetailOpen: (open: boolean) => void;
  createTask: (task: Omit<Task, "taskId" | "createdAt" | "updatedAt">) => Promise<void>;
  updateTask: (taskId: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  moveTask: (taskId: string, newStatus: TaskStatus) => void;
  addComment: (taskId: string, content: string) => Promise<void>;
  deleteComment: (taskId: string, commentId: string) => Promise<void>;
  uploadAttachment: (taskId: string, file: File) => Promise<void>;
  deleteAttachment: (taskId: string, attachmentId: string) => Promise<void>;
  addAssignee: (taskId: string, user: User) => void;
  removeAssignee: (taskId: string, userId: string) => void;

  // Actions - Tasks (reactions)
  addReaction: (taskId: string, emoji: string) => void;
  removeReaction: (taskId: string, reactionId: string) => void;

  // Actions - Users
  addUser: (user: Omit<User, "userId" | "createdAt" | "updatedAt">) => Promise<void>;
  updateUser: (userId: string, updates: Partial<User>) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;

  // Actions - Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Actions - Workspaces
  addWorkspace: (department:string) => void;
  editWorkspace?: (oldName: string, newName: string) => void;
  deleteWorkspace: (name: string) => Promise<void>;

  // Actions - UI
  setGlobalSearch: (search: string) => void;
  setNotificationPanelOpen: (open: boolean) => void;
  setActiveWorkspace: (workspace: string) => void;
  setActiveDepartmentFilter: (filter: string) => void;
}

const statusToColumnId = (status: TaskStatus): string => {
  const map: Record<TaskStatus, string> = {
    "Todo": "col-todo",
    "In Progress": "col-inprogress",
    "Review": "col-review",
    "Completed": "col-completed",
    "Blocked": "col-blocked",
    "Done": "col-done",
  };
  return map[status];
};

// Helper to map backend task to frontend Task type
function mapBackendTask(bt: any): Task {
  return {
    taskId: bt.taskId,
    departmentId: bt.departmentId || bt.departmentId || "",
    columnId: bt.columnId || statusToColumnId(bt.status || "Todo"),
    title: bt.title,
    description: bt.description || "",
    priority: bt.priority || "Medium",
    status: bt.status || "Todo",
    dueDate: bt.dueDate,
    hasVoiceNote: bt.hasVoiceNote || false,
    voiceNoteUrl: bt.voiceNoteUrl,
    createdBy: bt.createdBy,
    createdAt: bt.createdAt || new Date().toISOString(),
    updatedAt: bt.updatedAt || new Date().toISOString(),
    assignees: bt.assignees?.map((a: User) => {
      if (a.firstName) return a; // already mapped
      return mapBackendUserToFrontend(a);
    }) || [],
    comments: bt.Comments?.map((c: any) => ({
      commentId: c.commentId,
      taskId: c.taskId || bt.taskId,
      userId: c.userId,
      content: c.content,
      createdAt: c.createdAt,
      user: c.User ? mapBackendUserToFrontend(c.User) : (c.user ? mapBackendUserToFrontend(c.user) : undefined),
    })) || bt.comments || [],
    attachments: bt.Attachments?.map((a: { attachmentId: string; taskId?: string; name: string; url: string; fileSize: number; fileType: string; uploadedBy: string; createdAt: string }) => ({
      attachmentId: a.attachmentId,
      taskId: a.taskId || bt.taskId,
      name: a.name,
      url: a.url,
      size: a.fileSize,
      type: a.fileType,
      uploadedBy: a.uploadedBy,
      createdAt: a.createdAt,
    })) || bt.attachments || [],
    reactions: bt.Reactions?.map((r: any) => ({
      reactionId: r.reactionId,
      emoji: r.emoji,
      userId: r.userId,
      taskId: r.taskId || bt.taskId,
      createdAt: r.createdAt,
    })) || bt.reactions || [],
    activities: bt.TaskActivities?.map((a: any) => ({
      activityId: a.activityId,
      taskId: a.taskId || bt.taskId,
      changedBy: a.changedBy,
      actionType: a.actionType,
      oldValue: a.oldValue,
      newValue: a.newValue,
      createdAt: a.createdAt,
    })) || bt.activities || [],
  };
}

// Helper to map backend notification to frontend type
function mapBackendNotification(bn: any): Notification {
  return {
    notificationId: bn.notificationId,
    recipientId: bn.recipientId,
    senderId: bn.senderId,
    taskId: bn.taskId,
    type: bn.type || "task_assigned",
    message: bn.message,
    isRead: bn.isRead ?? false,
    createdAt: bn.createdAt || new Date().toISOString(),
    sender: bn.sender ? mapBackendUserToFrontend(bn.sender) : undefined,
    task: bn.Task ? mapBackendTask(bn.Task) : undefined,
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  // Initial state — no mock data
  currentUser: emptyUser,
  isAuthenticated: false,
  isLoading: false,

  /* --- commented out mock initial state ---
  // currentUser: mockUsers[0],
  // isAuthenticated: false,
  // tasks: mockTasks,
  // users: mockUsers,
  // notifications: mockNotifications,
  */

  tasks: [],
  selectedTask: null,
  isTaskDetailOpen: false,

  users: [],
  notifications: [],
  globalSearch: "",
  isNotificationPanelOpen: false,
  activeWorkspace: "All",
  activeDepartmentFilter: "All",
  workspaces: [],

  // --- Auth ---
  login: async (email: string, password: string) => {
    try {
      set({ isLoading: true });

      // --- Lovable preview fallback ---
      // The real backend runs on http://localhost:5000 which is NOT reachable
      // from the Lovable preview iframe. If we detect we're not on localhost,
      // sign in using mockUsers so the preview is usable without touching the
      // committed backend wiring.
      const isLocalDev =
        typeof window !== "undefined" &&
        (window.location.hostname === "localhost" ||
          window.location.hostname === "127.0.0.1");

      // if (!isLocalDev) {
      //   const mockUser =
      //     mockUsers.find((u) => u.email.toLowerCase() === email.toLowerCase()) ||
      //     mockUsers[0];
      //   localStorage.setItem("taskmanager_token", "lovable-preview-mock-token");
      //   const autoWorkspace =
      //     mockUser.role === "Employee" ? (mockUser.departmentId || "All") : "All";
      //   set({
      //     currentUser: mockUser,
      //     isAuthenticated: true,
      //     activeWorkspace: autoWorkspace,
      //     users: mockUsers,
      //     isLoading: false,
      //   });
      //   return true;
      // }

      const res = await authApi.login(email, password);
      const { token, user: backendUser } = res.data;
      
      console.log("login response in user appstore...",backendUser)

      // Store token
      localStorage.setItem("taskmanager_token", token);

      // Map backend user to frontend
      const fullName = `${backendUser.firstName,backendUser.lastName}`
      // const nameParts = (fullName  || "").trim().split(/\s+/);
      const currentUser: User = {
        userId: backendUser.userId,
        firstName: backendUser.firstName,
        lastName: backendUser.lastName ,
        email: backendUser.email,
        role: (backendUser.role as UserRole) || "Employee",
        departmentId:backendUser.departmentId,
        department: backendUser.department ? { departmentId: backendUser.department.departmentId, name: backendUser.department.name } : undefined,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      console.log("current user in appstore", currentUser)
      localStorage.setItem("currentUser..",currentUser.userId)
      const autoWorkspace = currentUser.role === "Employee" ? (currentUser.departmentId || "All") : "All";
      set({ currentUser, isAuthenticated: true, activeWorkspace: autoWorkspace, isLoading: false });

      // Fetch all data after login
      get().fetchAllData();

      return true;
    } catch (error) {
      set({ isLoading: false });
      console.error("Login failed:", error);
      return false;
    }

    /* --- commented out mock login ---
    // const user = mockUsers.find(u => u.email === email);
    // if (user) {
    //   const autoWorkspace = user.role === "Employee" ? (user.departmentId || "All") : "All";
    //   set({ currentUser: user, isAuthenticated: true, activeWorkspace: autoWorkspace });
    //   return true;
    // }
    // set({ currentUser: mockUsers[0], isAuthenticated: true });
    // return true;
    */
  },

  logout: () => {
    localStorage.removeItem("taskmanager_token");
    set({
      isAuthenticated: false,
      currentUser: emptyUser,
      tasks: [],
      users: [],
      notifications: [],
    });

    /* --- commented out mock logout ---
    // set({ isAuthenticated: false, currentUser: mockUsers[0] });
    */
  },

  // --- Data Fetching ---
  fetchUsers: async () => {
    try {
      const res = await usersApi.getAll();
      const users = (res.data.users || []).map(mapBackendUserToFrontend);
      console.log("fetched users in appstore...",users)
      set({ users });
    } catch (error) {
      console.error("Failed to fetch users:", error);
    }
  },

  fetchTasks: async () => {
    try {
      const res = await tasksApi.getAll();
      const tasks = (res.data.tasks || []).map(mapBackendTask);
      set({ tasks });
    } catch (error) {
      console.error("Failed to fetch tasks:", error);
    }
  },

  fetchDepartments: async () => {
    try {
      const res = await departmentsApi.getAll();
      const workspaces = res.data.departments || [];
      set({ workspaces });
    } catch (error) {
      console.error("Failed to fetch departments:", error);
    }
  },

  fetchNotifications: async () => {
    try {
      const res = await notificationsApi.getMyNotifications();
      const notifications = (res.data.notifications || []).map(mapBackendNotification);
      set({ notifications });
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  },

  fetchAllData: async () => {
    const state = get();
    await Promise.all([
      state.fetchUsers(),
      state.fetchTasks(),
      state.fetchNotifications(),
      state.fetchDepartments(),
    ]);
  },

  // --- Tasks ---
  setSelectedTask: (task) => set({ selectedTask: task }),
  setTaskDetailOpen: (open) => set({ isTaskDetailOpen: open }),

  // --- Internal: notify a list of recipient userIds about a task change ---
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  _notify: async (
    recipientId: string[],
    type: "task_assigned" | "task_completed" | "new_comment" | "due_date" | "status_changed",
    message: string,
    taskId?: string,
    // departmentId?: string
  ) => {
    // const { currentUser } = get();
    // const unique = Array.from(new Set(recipientIds.filter(id => id && id !== currentUser.userId)));
    // if (unique.length === 0) return;
    const { currentUser, users } = get();

    // Always include managers of the target department as recipients
    const managerIds = (users || [])
      .filter(u => u.role === "Manager")
      // .filter(u => u.role === "Manager" && (!departmentId || u.departmentId === departmentId))
      .map(u => u.userId);

    const unique = Array.from(
      new Set(
        [...recipientId, ...managerIds].filter(
          id => id && id !== currentUser.userId
        )
      )
    );
    console.log("creating notifications")
    if (unique.length === 0) return;
    await Promise.all(
      unique.map(async (recipientId) => {
        try {
            const res = await notificationsApi.create({
            type,
            message,
            recipientId: Array.isArray(recipientId) ? recipientId : [recipientId],
            senderId: currentUser.userId,
            taskId,
            // departmentId,
            });
            const created = mapBackendNotification(res.data.notification);
          // If the current user is the recipient (rare), surface it locally
          if (recipientId === currentUser.userId) {
            set(state => ({ notifications: [created, ...state.notifications] }));
          }
        } catch (err) {
          console.error("Failed to create notification:", err);
        }
      })
    );
    if (unique.length === 0) return;

    try {
      const res = await notificationsApi.create({
        type,
        message,
        recipientId: unique,
        senderId: currentUser.userId,
        taskId,
        // departmentId,
      });
      const created = (res.data.notifications || (res.data.notification ? [res.data.notification] : []))
        .map(mapBackendNotification);
      const mine = created.filter(n => n.recipientId === currentUser.userId);
      if (mine.length > 0) {
        set(state => ({ notifications: [...mine, ...state.notifications] }));
      }
    } catch (err) {
      console.error("Failed to create notifications:", err);
    }
  },

  createTask: async (taskData) => {
    const { currentUser } = get();
    const userLabel = `${currentUser.firstName} ${currentUser.lastName}`.trim() || "Someone";
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const voiceNoteFile: Blob | File | undefined = (taskData as any).voiceNoteFile;
      const payload = {
        title: taskData.title,
        description: taskData.description,
        priority: taskData.priority,
        status: taskData.status,
        dueDate: taskData.dueDate,
        assignees: taskData.assignees?.map(a => a.userId) || [],
        departmentId: taskData.departmentId,
        hasVoiceNote: !!voiceNoteFile || taskData.hasVoiceNote,
        // Only pass the local blob URL if there's no file to upload
        voiceNoteUrl: voiceNoteFile ? undefined : taskData.voiceNoteUrl,
        voiceNoteFile,
      };
      console.log("creating task in backend...in appstore...", payload);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await tasksApi.create(payload as any);
      const newTask = mapBackendTask(res.data.task);
      // Merge in assignees from local data since backend might not return them
      newTask.assignees = taskData.assignees || [];
      // Preserve voice note locally in case backend didn't echo it back
      if (taskData.hasVoiceNote && taskData.voiceNoteUrl) {
        newTask.hasVoiceNote = true;
        newTask.voiceNoteUrl = taskData.voiceNoteUrl;
      }
      newTask.attachments = [];
      set(state => ({ tasks: [...state.tasks, newTask] }));

      // Upload attachment files (if any) via backend so they are persisted
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const files: File[] = (taskData as any).attachmentFiles || [];
      for (const file of files) {
        try {
          const ares = await attachmentsApi.create(newTask.taskId, file);
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const a = (ares.data as any).attachment;
          const mapped = {
            attachmentId: a.attachmentId,
            taskId: a.taskId || newTask.taskId,
            name: a.name,
            url: a.url,
            size: a.fileSize,
            type: a.fileType,
            uploadedBy: a.uploadedBy,
            createdAt: a.createdAt || new Date().toISOString(),
          };
          set(state => ({
            tasks: state.tasks.map(t =>
              t.taskId === newTask.taskId
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                ? { ...t, attachments: [...(t.attachments || []), mapped as any] }
                : t
            ),
          }));
        } catch (uploadErr) {
          console.error("Failed to upload attachment:", uploadErr);
        }
      }

      // Notify all assignees that they were assigned a new task
      const recipients = (taskData.assignees || []).map(a => a.userId);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (get() as any)._notify(
        recipients,
        "task_assigned",
        `${userLabel} assigned you a new task "${newTask.title}"`,
        newTask.taskId,
        newTask.departmentId
      );
    } catch (error) {
      console.error("Failed to create task:", error);
      // Fallback: create locally
      const fallbackTask: Task = {
        ...taskData,
        taskId: `t${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        comments: [],
        attachments: taskData.attachments || [],
        activities: [],
      };
      set(state => ({ tasks: [...state.tasks, fallbackTask] }));
    }

    /* --- commented out mock createTask ---
    // const newTask: Task = {
    //   ...taskData,
    //   taskId: `t${Date.now()}`,
    //   createdAt: new Date().toISOString(),
    //   updatedAt: new Date().toISOString(),
    //   comments: [],
    //   attachments: taskData.attachments || [],
    //   activities: [],
    // };
    // set(state => ({ tasks: [...state.tasks, newTask] }));
    */
  },

  updateTask: async (taskId, updates) => {
    const prevTask = get().tasks.find(t => t.taskId === taskId);

    // Optimistic update
    set(state => ({
      tasks: state.tasks.map(t =>
        t.taskId === taskId
          ? { ...t, ...updates, updatedAt: new Date().toISOString() }
          : t
      ),
      selectedTask:
        state.selectedTask?.taskId === taskId
          ? { ...state.selectedTask, ...updates }
          : state.selectedTask,
    }));

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const voiceNoteFile: Blob | File | undefined = (updates as any).voiceNoteFile;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const payload: any = {};
      if (updates.title) payload.title = updates.title;
      if (updates.description) payload.description = updates.description;
      if (updates.priority) payload.priority = updates.priority;
      if (updates.status) payload.status = updates.status;
      if (updates.dueDate) payload.dueDate = updates.dueDate;
      if (updates.hasVoiceNote !== undefined) payload.hasVoiceNote = updates.hasVoiceNote;
      // Only send a stored URL when we are NOT uploading a new file (blob: URLs are local)
      if (updates.voiceNoteUrl !== undefined && !voiceNoteFile) {
        payload.voiceNoteUrl = updates.voiceNoteUrl;
      }
      if (voiceNoteFile) payload.voiceNoteFile = voiceNoteFile;
      if (updates.assignees !== undefined) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        payload.assignees = (updates.assignees || []).map((a: any) =>
          typeof a === "string" ? a : a.userId
        );
      }
      await tasksApi.update(taskId, payload);
    } catch (error) {
      console.error("Failed to update task:", error);
    }

    // --- Build & send notifications based on what changed ---
    if (prevTask) {
      const { currentUser } = get();
      const userLabel = `${currentUser.firstName} ${currentUser.lastName}`.trim() || "Someone";
      const recipientId = (prevTask.assignees || []).map(a => a.userId);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const notify = (get() as any)._notify;

      if (updates.status && updates.status !== prevTask.status) {
        // 1. Map the generic notification type dynamically
        let notificationType = "status_changed";
        
        if (updates.status === "Completed" || updates.status === "Done") {
          notificationType = "task_completed"; 
        }
      
        // 2. Pass the notification payload down to your notification utility
        notify(
          recipientId,
          notificationType, // Passes "status_changed" or "task_completed"
          `${userLabel} moved the task "${prevTask.title}" to ${updates.status}`,
          taskId,
          updates.status    // <-- CRITICAL: Pass updates.status right here!
        );
      }
      if (updates.priority && updates.priority !== prevTask.priority) {
        notify(
          recipientId,
          "task_assigned",
          `${userLabel} changed priority of "${prevTask.title}" to ${updates.priority}`,
          taskId,
          // prevTask.departmentId
        );
      }
      if (updates.dueDate && updates.dueDate !== prevTask.dueDate) {
        notify(
          recipientId,
          "due_date",
          `${userLabel} updated the due date of "${prevTask.title}"`,
          taskId,
          // prevTask.departmentId
        );
      }
      if (updates.title && updates.title !== prevTask.title) {
        notify(
          recipientId,
          "task_assigned",
          `${userLabel} renamed task to "${updates.title}"`,
          taskId,
          // prevTask.departmentId
        );
      }
    }
  },

  deleteTask: async (taskId) => {
    // Optimistic delete
    set(state => ({
      tasks: state.tasks.filter(t => t.taskId !== taskId),
      selectedTask: state.selectedTask?.taskId === taskId ? null : state.selectedTask,
      isTaskDetailOpen: state.selectedTask?.taskId === taskId ? false : state.isTaskDetailOpen,
    }));

    try {
      await tasksApi.delete(taskId);
    } catch (error) {
      console.error("Failed to delete task:", error);
      // Re-fetch on error to restore state
      get().fetchTasks();
    }

    /* --- commented out mock deleteTask ---
    // set(state => ({
    //   tasks: state.tasks.filter(t => t.taskId !== taskId),
    //   selectedTask: state.selectedTask?.taskId === taskId ? null : state.selectedTask,
    //   isTaskDetailOpen: state.selectedTask?.taskId === taskId ? false : state.isTaskDetailOpen,
    // }));
    */
  },

  moveTask: (taskId, newStatus) => {
    const newColumnId = statusToColumnId(newStatus);
    const prevTask = get().tasks.find(t => t.taskId === taskId);
    set(state => {
      const updatedTasks = state.tasks.map(t =>
        t.taskId === taskId
          ? { ...t, status: newStatus, columnId: newColumnId, updatedAt: new Date().toISOString() }
          : t
      );
      return {
        tasks: updatedTasks,
        selectedTask: state.selectedTask?.taskId === taskId
          ? { ...state.selectedTask, status: newStatus, columnId: newColumnId }
          : state.selectedTask,
      };
    });

    // Fire-and-forget update to backend
    tasksApi.update(taskId, { status: newStatus, columnId: newColumnId }).catch(err =>
      console.error("Failed to move task:", err)
    );

    if (prevTask && prevTask.status !== newStatus) {
      const { currentUser } = get();
      const userLabel = `${currentUser.firstName} ${currentUser.lastName}`.trim() || "Someone";
      
      // Grab all userIds of people assigned to this task
      const recipientId = (prevTask.assignees || []).map(a => a.userId);
      
      // As requested: Force the notification type to 'status_updated' for any move
      const type = "status_changed";
    
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (get() as any)._notify(
        recipientId,
        type,
        `${userLabel} moved the task "${prevTask.title}" from  "${prevTask.status}" to "${newStatus}"`,
        taskId,
        newStatus // <-- Pass newStatus as the 5th argument so the backend catches it!
      );
    }
  },

  addComment: async (taskId, content) => {
    const { currentUser, tasks } = get();
    const task = tasks.find(t => t.taskId === taskId);
    const tempId = `c${Date.now()}`;
    const optimistic: Comment = {
      commentId: tempId,
      taskId,
      userId: currentUser.userId,
      content,
      createdAt: new Date().toISOString(),
      user: currentUser,
    };

    set(state => ({
      tasks: state.tasks.map(t =>
        t.taskId === taskId
          ? { ...t, comments: [...(t.comments || []), optimistic] }
          : t
      ),
      selectedTask: state.selectedTask?.taskId === taskId
        ? { ...state.selectedTask, comments: [...(state.selectedTask.comments || []), optimistic] }
        : state.selectedTask,
    }));

    let commentSaved = false;
    try {
      const res = await commentsApi.create({ content, taskId });
      const saved = res.data.comment;
      const { users} = get();
      const resolvedUser = saved.User
        ? mapBackendUserToFrontend(saved.User)
        : (saved.user
            ? mapBackendUserToFrontend(saved.user)
            : (users.find(u => u.userId === (saved.userId || currentUser.userId)) || currentUser));
      const realComment: Comment = {
        commentId: saved.commentId,
        taskId: saved.taskId || taskId,
        userId: saved.userId || currentUser.userId,
        content: saved.content,
        createdAt: saved.createdAt || new Date().toISOString(),
        user: resolvedUser,
      };

      // Notify assignees + department managers that a new comment was added
    // if (saved) {
    console.log("going to send notifications")
      // const { users } = get();
      const userLabel = `${currentUser.firstName} ${currentUser.lastName}`.trim() || "Someone";
      const assigneeIds = (task.assignees || []).map(a => a.userId);
      const managerIds = (users || [])
        .filter(u => u.role === "Manager")
        // .filter(u => u.role === "Manager" && (!task.departmentId || u.departmentId === task.departmentId))
        .map(u => u.userId);
      const recipientId = Array.from(new Set([...assigneeIds, ...managerIds]));
      console.log("[comment] notifying recipients:", recipientId);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (get() as any)._notify(
        recipientId,
        "new_comment",
        `${userLabel} commented on "${task.title}": ${content.slice(0, 80)}`,
        taskId,
        // task.departmentId
      );
    // }
      // Replace optimistic with saved
      set(state => ({
        tasks: state.tasks.map(t =>
          t.taskId === taskId
            ? { ...t, comments: (t.comments || []).map(c => c.commentId === tempId ? realComment : c) }
            : t
        ),
        selectedTask: state.selectedTask?.taskId === taskId
          ? { ...state.selectedTask, comments: (state.selectedTask.comments || []).map(c => c.commentId === tempId ? realComment : c) }
          : state.selectedTask,
      }));
      commentSaved = true;
    } catch (err) {
      console.error("Failed to create comment:", err);
      // Rollback
      set(state => ({
        tasks: state.tasks.map(t =>
          t.taskId === taskId
            ? { ...t, comments: (t.comments || []).filter(c => c.commentId !== tempId) }
            : t
        ),
        selectedTask: state.selectedTask?.taskId === taskId
          ? { ...state.selectedTask, comments: (state.selectedTask.comments || []).filter(c => c.commentId !== tempId) }
          : state.selectedTask,
      }));
      return;
    }

    // Notify all assignees that a new comment was added

    // if (task) {
    //   const userLabel = `${currentUser.firstName} ${currentUser.lastName}`.trim() || "Someone";
    //   const recipientIds = (task.assignees || []).map(a => a.userId);
    //   // eslint-disable-next-line @typescript-eslint/no-explicit-any
    //   (get() as any)._notify(
    //     recipientIds,
    //     "new_comment",
    //     `${userLabel} commented on "${task.title}": ${content.slice(0, 80)}`,
    //     taskId,
    //     task.departmentId
    //   );
    // }
  },

  deleteComment: async (taskId, commentId) => {
    const prevTasks = get().tasks;
    // Optimistic remove
    set(state => ({
      tasks: state.tasks.map(t =>
        t.taskId === taskId
          ? { ...t, comments: (t.comments || []).filter(c => c.commentId !== commentId) }
          : t
      ),
      selectedTask: state.selectedTask?.taskId === taskId
        ? { ...state.selectedTask, comments: (state.selectedTask.comments || []).filter(c => c.commentId !== commentId) }
        : state.selectedTask,
    }));
    try {
      await commentsApi.delete(commentId);
    } catch (err) {
      console.error("Failed to delete comment:", err);
      set({ tasks: prevTasks });
    }
  },

  uploadAttachment: async (taskId, file) => {
    try {
      const res = await attachmentsApi.create(taskId, file);
      const a = res.data.attachment;
      const mapped = {
        attachmentId: a.attachmentId,
        taskId: a.taskId || taskId,
        name: a.name,
        url: a.url,
        size: a.fileSize,
        type: a.fileType,
        uploadedBy: a.uploadedBy,
        createdAt: a.createdAt || new Date().toISOString(),
      };
      set(state => ({
        tasks: state.tasks.map(t =>
          t.taskId === taskId
            ? { ...t, attachments: [...(t.attachments || []), mapped as any] }
            : t
        ),
        selectedTask: state.selectedTask?.taskId === taskId
          ? { ...state.selectedTask, attachments: [...(state.selectedTask.attachments || []), mapped as any] }
          : state.selectedTask,
      }));
    } catch (err) {
      console.error("Failed to upload attachment:", err);
    }
  },

  deleteAttachment: async (taskId, attachmentId) => {
    const prevTasks = get().tasks;
    set(state => ({
      tasks: state.tasks.map(t =>
        t.taskId === taskId
          ? { ...t, attachments: (t.attachments || []).filter(a => a.attachmentId !== attachmentId) }
          : t
      ),
      selectedTask: state.selectedTask?.taskId === taskId
        ? { ...state.selectedTask, attachments: (state.selectedTask.attachments || []).filter(a => a.attachmentId !== attachmentId) }
        : state.selectedTask,
    }));
    try {
      await attachmentsApi.delete(attachmentId);
    } catch (err) {
      console.error("Failed to delete attachment:", err);
      set({ tasks: prevTasks });
    }
  },

  addAssignee: (taskId, user) => {
    const prevTask = get().tasks.find(t => t.taskId === taskId);
    set(state => {
      const updatedTasks = state.tasks.map(t => {
        if (t.taskId !== taskId) return t;
        const already = t.assignees?.some(a => a.userId === user.userId);
        if (already) return t;
        return { ...t, assignees: [...(t.assignees || []), user] };
      });
      const updatedSelected = state.selectedTask?.taskId === taskId
        ? updatedTasks.find(t => t.taskId === taskId) ?? state.selectedTask
        : state.selectedTask;
      return { tasks: updatedTasks, selectedTask: updatedSelected ?? null };
    });

    if (prevTask) {
      const { currentUser } = get();
      const userLabel = `${currentUser.firstName} ${currentUser.lastName}`.trim() || "Someone";
      // Notify the newly added assignee + existing assignees
      const recipientIds = [
        user.userId,
        ...(prevTask.assignees || []).map(a => a.userId),
      ];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (get() as any)._notify(
        recipientIds,
        "task_assigned",
        `${userLabel} added ${user.firstName} ${user.lastName} as an assignee on "${prevTask.title}"`,
        taskId,
        // prevTask.departmentId
      );
    }
  },

  removeAssignee: (taskId, userId) => {
    const prevTask = get().tasks.find(t => t.taskId === taskId);
    const removedUser = prevTask?.assignees?.find(a => a.userId === userId);
    set(state => {
      const updatedTasks = state.tasks.map(t => {
        if (t.taskId !== taskId) return t;
        return { ...t, assignees: (t.assignees || []).filter(a => a.userId !== userId) };
      });
      const updatedSelected = state.selectedTask?.taskId === taskId
        ? updatedTasks.find(t => t.taskId === taskId) ?? state.selectedTask
        : state.selectedTask;
      return { tasks: updatedTasks, selectedTask: updatedSelected ?? null };
    });

    if (prevTask && removedUser) {
      const { currentUser } = get();
      const userLabel = `${currentUser.firstName} ${currentUser.lastName}`.trim() || "Someone";
      const recipientIds = (prevTask.assignees || []).map(a => a.userId);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (get() as any)._notify(
        recipientIds,
        "task_assigned",
        `${userLabel} removed ${removedUser.firstName} ${removedUser.lastName} from "${prevTask.title}"`,
        taskId,
        // prevTask.departmentId
      );
    }
  },

  // --- Reactions ---
  addReaction: (taskId, emoji) => {
    const { currentUser } = get();
    const newReaction = {
      reactionId: `r${Date.now()}`,
      emoji,
      userId: currentUser.userId,
      taskId,
      createdAt: new Date().toISOString(),
    };
    set(state => ({
      tasks: state.tasks.map(t =>
        t.taskId === taskId
          ? { ...t, reactions: [...(t.reactions || []), newReaction] }
          : t
      ),
      selectedTask: state.selectedTask?.taskId === taskId
        ? { ...state.selectedTask, reactions: [...(state.selectedTask.reactions || []), newReaction] }
        : state.selectedTask,
    }));
  },

  removeReaction: (taskId, reactionId) => {
    set(state => ({
      tasks: state.tasks.map(t =>
        t.taskId === taskId
          ? { ...t, reactions: (t.reactions || []).filter(r => r.reactionId !== reactionId) }
          : t
      ),
      selectedTask: state.selectedTask?.taskId === taskId
        ? { ...state.selectedTask, reactions: (state.selectedTask.reactions || []).filter(r => r.reactionId !== reactionId) }
        : state.selectedTask,
    }));
  },

  // --- Users ---
  addUser: async (userData) => {
    try {
      const backendPayload = mapFrontendToBackendPayload(userData);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await usersApi.create(backendPayload as any);
      console.log("adding user to backend...in appstore...",res)
      const newUser = mapBackendUserToFrontend(res.data.user);
      set(state => {
        if (!newUser.department && newUser.departmentId) {
          const ws = state.workspaces.find(w => w.departmentId === newUser.departmentId);
          if (ws) newUser.department = { departmentId: ws.departmentId, name: ws.name };
        }
        return { users: [...state.users, newUser] };
      });

      // Notify the newly added user only
      try {
        const { currentUser } = get();
        await notificationsApi.create({
          type: "user_created",
          message: `Welcome ${newUser.firstName}! Your account has been created${newUser.department?.name ? ` in ${newUser.department.name} and your password is ${newUser.email}-${newUser.firstName}` : ""}.`,
          recipientId: [newUser.userId],
          senderId: currentUser?.userId,
          // departmentId: newUser.departmentId,
        });
      } catch (notifErr) {
        console.error("Failed to send new-user notification:", notifErr);
      }
    } catch (error) {
      console.error("Failed to create user:", error);
      // Fallback: create locally
      const fallbackUser: User = {
        ...userData,
        userId: `u${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      set(state => ({ users: [...state.users, fallbackUser] }));
    }

    /* --- commented out mock addUser ---
    // const newUser: User = {
    //   ...userData,
    //   userId: `u${Date.now()}`,
    //   createdAt: new Date().toISOString(),
    //   updatedAt: new Date().toISOString(),
    // };
    // set(state => ({ users: [...state.users, newUser] }));
    */
  },

  updateUser: async (userId, updates) => {
    // Optimistic update
    set(state => ({
      users: state.users.map(u =>
        u.userId === userId
          ? { ...u, ...updates, updatedAt: new Date().toISOString() }
          : u
      ),
    }));

    try {
      const backendPayload = mapFrontendToBackendPayload(updates);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await usersApi.update(userId, backendPayload as any);
      console.log("updating user in backend...in ...",res)
    } catch (error) {
      console.error("Failed to update user:", error);
      // Re-fetch on error
      get().fetchUsers();
    }

    /* --- commented out mock updateUser ---
    // set(state => ({
    //   users: state.users.map(u =>
    //     u.userId === userId
    //       ? { ...u, ...updates, updatedAt: new Date().toISOString() }
    //       : u
    //   ),
    // }));
    */
  },

  deleteUser: async (userId) => {
    // Optimistic delete
    set(state => ({
      users: state.users.filter(u => u.userId !== userId),
    }));

    try {
      await usersApi.delete(userId);
    } catch (error) {
      console.error("Failed to delete user:", error);
      get().fetchUsers();
    }

    /* --- commented out mock deleteUser ---
    // set(state => ({
    //   users: state.users.filter(u => u.userId !== userId),
    // }));
    */
  },

  // --- Notifications ---
  markNotificationRead: (id) => {
    set(state => ({
      notifications: state.notifications.map(n =>
        n.notificationId === id ? { ...n, isRead: true } : n
      ),
    }));

    // Fire-and-forget backend update
    notificationsApi.update(id, { isRead: true }).catch(err =>
      console.error("Failed to mark notification read:", err)
    );
  },

  markAllNotificationsRead: () => {
    set(state => ({
      notifications: state.notifications.map(n => ({ ...n, isRead: true })),
    }));

    // Mark each notification as read on backend
    const { notifications } = get();
    notifications.filter(n => !n.isRead).forEach(n => {
      notificationsApi.update(n.notificationId, { isRead: true }).catch(err =>
        console.error("Failed to mark notification read:", err)
      );
    });
  },

  // --- Workspaces ---
  addWorkspace: async (dept) => {
    const res = await departmentsApi.create({ name: dept });
    const created = res.data?.department;
    if (created) {
      set(state => ({
        workspaces: state.workspaces.some(w => w.departmentId === created.departmentId)
          ? state.workspaces
          : [...state.workspaces, created],
      }));
    } else {
      try {
        const all = await departmentsApi.getAll();
        set({ workspaces: all.data.departments || [] });
      } catch (e) {
        console.error("Failed to refresh departments:", e);
      }
    }
  },

  // editWorkspace: (oldName, newName) => {
  //   set(state => ({
  //     workspaces: state.workspaces.map(w => w === oldName ? newName : w),
  //     activeWorkspace: state.activeWorkspace === oldName ? newName : state.activeWorkspace,
  //     users: state.users.map(u => u.departmentId === oldName ? { ...u, departmentId: newName } : u),
  //     tasks: state.tasks.map(t => t.departmentId === oldName ? { ...t, departmentId: newName } : t),
  //   }));
  // },

  deleteWorkspace: async (name) => {
    const ws = get().workspaces.find(w => w.name === name);
    if (!ws) return;
    try {
      await departmentsApi.delete(ws.departmentId);
      set(state => ({
        workspaces: state.workspaces.filter(w => w.departmentId !== ws.departmentId),
        activeWorkspace: state.activeWorkspace === name ? "All" : state.activeWorkspace,
      }));
    } catch (e) {
      console.error("Failed to delete department:", e);
      throw e;
    }
  },

  // --- UI ---
  setGlobalSearch: (search) => set({ globalSearch: search }),
  setNotificationPanelOpen: (open) => set({ isNotificationPanelOpen: open }),
  setActiveWorkspace: (workspace) => set({ activeWorkspace: workspace }),
  setActiveDepartmentFilter: (filter) => set({ activeDepartmentFilter: filter }),
}));
