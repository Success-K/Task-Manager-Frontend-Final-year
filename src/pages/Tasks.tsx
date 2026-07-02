/* eslint-disable @typescript-eslint/no-unused-expressions */
import { useState, useMemo } from "react";
import { Plus, Search, Filter, CheckSquare, Square, X, Trash2 } from "lucide-react";
import { useAppStore, isEmployee, isAdminOrManager, canDeleteTask } from "@/store/useAppStore";
import { PageHeader } from "@/components/layout/PageHeader";
import { PriorityBadge, StatusBadge } from "@/components/shared/Badges";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { CreateTaskModal } from "@/components/tasks/CreateTaskModal";
import { TaskDetailPanel } from "@/components/tasks/TaskDetailPanel";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import type { TaskPriority, TaskStatus } from "@/types";

const PRIORITY_OPTIONS: Array<TaskPriority | "All"> = ["All", "High", "Medium", "Low"];
const STATUS_OPTIONS: Array<TaskStatus | "All"> = ["All", "Todo", "In Progress", "Review", "Completed", "Blocked"];

const Tasks = () => {
  const { tasks, setSelectedTask, setTaskDetailOpen, globalSearch, users, deleteTask, currentUser, activeWorkspace } = useAppStore();
  const { toast } = useToast();
  const [search, setSearch] = useState("");

  const effectiveSearch = globalSearch || search;
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "All">("All");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "All">("All");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("All");
  const [showFilters, setShowFilters] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState<{ type: "single" | "mass"; taskId?: string; taskTitle?: string } | null>(null);

  const filteredTasks = useMemo(() => {
    return tasks.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    ).filter(task => {
      // Workspace filter
      if (activeWorkspace !== "All") {
        const taskWs = task.departmentId || task.assignees?.[0]?.departmentId;
        if (taskWs && taskWs !== activeWorkspace) return false;
        if (!taskWs) return false;
      }

      // Employee: only see tasks assigned to them or in their department
      if (isEmployee(currentUser)) {
        const isAssigned = task.assignees?.some(a => a.userId === currentUser.userId);
        const isInDept = task.departmentId === currentUser.departmentId;
        if (!isAssigned && !isInDept) return false;
      }

      const q = effectiveSearch.toLowerCase();
      const assigneeName = task.assignees?.map(a => `${a.firstName} ${a.lastName}`.toLowerCase()).join(" ") || "";
      const matchesSearch =
        effectiveSearch === "" ||
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q) ||
        assigneeName.includes(q);
      const matchesPriority = priorityFilter === "All" || task.priority === priorityFilter;
      const matchesStatus = statusFilter === "All" || task.status === statusFilter;
      const matchesAssignee =
        assigneeFilter === "All" ||
        task.assignees?.some(a => a.userId === assigneeFilter);
      return matchesSearch && matchesPriority && matchesStatus && matchesAssignee;
    });
  }, [tasks, effectiveSearch, priorityFilter, statusFilter, assigneeFilter, currentUser, activeWorkspace]);

  const handleTaskClick = (task: typeof tasks[0]) => {
    setSelectedTask(task);
    setTaskDetailOpen(true);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleConfirmDelete = () => {
    if (!confirmDelete) return;
    if (confirmDelete.type === "single" && confirmDelete.taskId) {
      deleteTask(confirmDelete.taskId);
      toast({ title: "Task Deleted", description: `"${confirmDelete.taskTitle}" has been deleted.` });
    } else if (confirmDelete.type === "mass") {
      selectedIds.forEach(id => deleteTask(id));
      toast({ title: "Tasks Deleted", description: `${selectedIds.size} task(s) have been deleted.` });
      setSelectedIds(new Set());
    }
    setConfirmDelete(null);
  };

  const activeFilterCount = [
    priorityFilter !== "All",
    statusFilter !== "All",
    assigneeFilter !== "All",
  ].filter(Boolean).length;

  return (
    <div className="flex flex-col min-h-full">
      <div className="px-6 pt-6 pb-4">
        <PageHeader
          title="Task Backlog"
          subtitle="View and manage all your tasks in one place"
          actions={
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl primary-gradient text-primary-foreground font-semibold text-sm hover:opacity-90 transition-all shadow-md"
            >
              <Plus className="w-4 h-4" />
              New Task
            </button>
          }
        />
      </div>

      <div className="px-6 flex-1">
        {/* Search bar */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search tasks by title, description or assignee..."
            value={effectiveSearch}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-border bg-card text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
          />
        </div>

        {/* Filter button + mass delete */}
        <div className="mb-4 flex items-center gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-all ${
              showFilters || activeFilterCount > 0
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            <Filter className="w-4 h-4" />
            Filters
            {activeFilterCount > 0 && (
              <span className="w-5 h-5 rounded-full primary-gradient text-primary-foreground text-xs flex items-center justify-center font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>

          {canDeleteTask(currentUser) && selectedIds.size > 0 && (
            <button
              onClick={() => setConfirmDelete({ type: "mass" })}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-destructive/40 bg-destructive/10 text-destructive text-sm font-medium hover:bg-destructive/20 transition-all"
            >
              <Trash2 className="w-4 h-4" />
              Delete ({selectedIds.size})
            </button>
          )}
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="mb-4 p-4 bg-card rounded-xl border border-border animate-fade-in space-y-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-2 block">Priority</label>
              <div className="flex gap-2 flex-wrap">
                {PRIORITY_OPTIONS.map(p => (
                  <button
                    key={p}
                    onClick={() => setPriorityFilter(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      priorityFilter === p
                        ? "primary-gradient text-primary-foreground"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-2 block">Status</label>
              <div className="flex gap-2 flex-wrap">
                {STATUS_OPTIONS.map(s => (
                  <button
                    key={s}
                    onClick={() => setStatusFilter(s)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      statusFilter === s
                        ? "primary-gradient text-primary-foreground"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-2 block">Assignee</label>
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => setAssigneeFilter("All")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    assigneeFilter === "All"
                      ? "primary-gradient text-primary-foreground"
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All
                </button>
                {users.filter(u => u.isActive).map(u => (
                  <button
                    key={u.userId}
                    onClick={() => setAssigneeFilter(u.userId)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      assigneeFilter === u.userId
                        ? "primary-gradient text-primary-foreground"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {u.firstName} {u.lastName}
                  </button>
                ))}
              </div>
            </div>
            {activeFilterCount > 0 && (
              <button
                onClick={() => { setPriorityFilter("All"); setStatusFilter("All"); setAssigneeFilter("All"); }}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors"
              >
                <X className="w-3 h-3" /> Clear all filters
              </button>
            )}
          </div>
        )}

        {/* Task List */}
        <div className="space-y-2 mb-6">
          {filteredTasks.length === 0 ? (
            <div className="bg-card rounded-xl border border-border py-16 text-center text-muted-foreground">
              <p className="text-lg font-medium">No tasks found</p>
              <p className="text-sm mt-1">Try adjusting your filters or search</p>
            </div>
          ) : (
            filteredTasks.map((task, index) => (
              <div
                key={task.taskId}
                onClick={() => handleTaskClick(task)}
                className="flex items-center gap-4 px-4 py-4 cursor-pointer rounded-xl border border-transparent bg-card
                  transition-all duration-200
                  hover:border-primary/40 hover:shadow-[0_4px_24px_hsl(252_82%_57%/0.12)]
                  hover:bg-white
                  group
                  backdrop-blur-sm"
                style={{ boxShadow: "0 1px 4px hsl(230 15% 88% / 0.5)" }}
              >
                {canDeleteTask(currentUser) && (
                  <button
                    onClick={e => { e.stopPropagation(); toggleSelect(task.taskId); }}
                    className="text-muted-foreground hover:text-primary transition-colors flex-shrink-0"
                  >
                    {selectedIds.has(task.taskId) ? (
                      <CheckSquare className="w-4 h-4 text-primary" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                )}

                <span className="text-xs font-medium text-muted-foreground w-6 flex-shrink-0">
                  #{index + 1}
                </span>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">{task.title}</p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{task.description}</p>
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  <PriorityBadge priority={task.priority} />
                  <StatusBadge status={task.status} />
                  <div className="flex items-center -space-x-2">
                    {task.assignees?.slice(0, 3).map(u => (
                      <div key={u.userId} className="relative" title={`${u.firstName} ${u.lastName}`}>
                        <UserAvatar user={u} size="sm" />
                      </div>
                    ))}
                    {(task.assignees?.length || 0) > 3 && (
                      <div className="w-6 h-6 rounded-full bg-secondary border-2 border-card flex items-center justify-center text-xs font-bold text-muted-foreground">
                        +{(task.assignees?.length || 0) - 3}
                      </div>
                    )}
                  </div>
                  {canDeleteTask(currentUser) && (
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        setConfirmDelete({ type: "single", taskId: task.taskId, taskTitle: task.title });
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                      title="Delete task"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Confirm Delete Dialog */}
      <Dialog open={!!confirmDelete} onOpenChange={open => !open && setConfirmDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              {confirmDelete?.type === "mass"
                ? `Are you sure you want to delete ${selectedIds.size} selected task(s)? This action cannot be undone.`
                : `Are you sure you want to delete "${confirmDelete?.taskTitle}"? This action cannot be undone.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <button
              onClick={() => setConfirmDelete(null)}
              className="flex-1 py-2.5 rounded-xl border border-border bg-secondary text-foreground font-medium text-sm hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmDelete}
              className="flex-1 py-2.5 rounded-xl bg-destructive text-destructive-foreground font-semibold text-sm hover:opacity-90 transition-all"
            >
              Delete
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CreateTaskModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
      <TaskDetailPanel />
    </div>
  );
};

export default Tasks;
