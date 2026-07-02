import { useState } from "react";
import { Plus, Filter, SortAsc, X, ChevronDown } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { PageHeader } from "@/components/layout/PageHeader";
import { KanbanBoard } from "@/components/kanban/KanbanBoard";
import { CreateTaskModal } from "@/components/tasks/CreateTaskModal";
import { TaskDetailPanel } from "@/components/tasks/TaskDetailPanel";
import type { TaskPriority, TaskStatus } from "@/types";

const TABS = ["By Status", "By Total Tasks", "Tasks Due", "Extra Tasks", "Tasks Completed"];
const PRIORITY_OPTIONS: Array<TaskPriority | "All"> = ["All", "High", "Medium", "Low"];
const STATUS_OPTIONS: Array<TaskStatus | "All"> = ["All", "Todo", "In Progress", "Review", "Completed", "Blocked"];

type SortOption = "newest" | "oldest" | "priority" | "due_date";

const Dashboard = () => {
  const { tasks, users, globalSearch, activeWorkspace, activeDepartmentFilter } = useAppStore();
  const [activeTab, setActiveTab] = useState("By Status");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>("Todo");
  const [showFilters, setShowFilters] = useState(false);
  const [showSortMenu, setShowSortMenu] = useState(false);

  // Filters
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "All">("All");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "All">("All");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("All");
  const [sortBy, setSortBy] = useState<SortOption>("newest");

  const handleAddTask = (status?: TaskStatus) => {
    setDefaultStatus(status || "Todo");
    setIsCreateModalOpen(true);
  };

  const activeFilterCount = [
    priorityFilter !== "All",
    statusFilter !== "All",
    assigneeFilter !== "All",
  ].filter(Boolean).length;

  const sortLabels: Record<SortOption, string> = {
    newest: "Newest first",
    oldest: "Oldest first",
    priority: "By priority",
    due_date: "By due date",
  };

  const tabs = (
    <div className="flex items-center gap-0 border-b border-border">
      {TABS.map(tab => (
        <button
          key={tab}
          onClick={() => setActiveTab(tab)}
          className={`px-4 py-2 text-sm font-medium transition-all relative whitespace-nowrap ${
            activeTab === tab
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {tab}
          {activeTab === tab && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 primary-gradient rounded-full" />
          )}
        </button>
      ))}
    </div>
  );

  const headerActions = (
    <div className="flex items-center gap-2">
      {/* Filters button */}
      <div className="relative">
        <button
          onClick={() => { setShowFilters(v => !v); setShowSortMenu(false); }}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-all ${
            showFilters || activeFilterCount > 0
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-border bg-card text-muted-foreground hover:text-foreground hover:border-primary/30"
          }`}
        >
          <Filter className="w-4 h-4" />
          Filters
          {activeFilterCount > 0 && (
            <span className="w-4 h-4 rounded-full primary-gradient text-primary-foreground text-xs flex items-center justify-center font-bold">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* Filter dropdown */}
        {showFilters && (
          <div className="absolute top-full left-0 mt-2 w-80 bg-card rounded-xl border border-border shadow-xl z-30 p-4 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">Filters</span>
              <button onClick={() => setShowFilters(false)} className="p-1 rounded text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Priority */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-2 block">Priority</label>
              <div className="flex gap-1.5 flex-wrap">
                {PRIORITY_OPTIONS.map(p => (
                  <button
                    key={p}
                    onClick={() => setPriorityFilter(p)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                      priorityFilter === p ? "primary-gradient text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-2 block">Status</label>
              <div className="flex gap-1.5 flex-wrap">
                {STATUS_OPTIONS.map(s => (
                  <button
                    key={s}
                    onClick={() => setStatusFilter(s)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                      statusFilter === s ? "primary-gradient text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Assignee */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-2 block">Assignee</label>
              <div className="flex gap-1.5 flex-wrap">
                <button
                  onClick={() => setAssigneeFilter("All")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                    assigneeFilter === "All" ? "primary-gradient text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All
                </button>
                {users.filter(u => u.isActive).map(u => (
                  <button
                    key={u.userId}
                    onClick={() => setAssigneeFilter(u.userId)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                      assigneeFilter === u.userId ? "primary-gradient text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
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
      </div>

      {/* Sort button */}
      <div className="relative">
        <button
          onClick={() => { setShowSortMenu(v => !v); setShowFilters(false); }}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-card text-sm text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all"
        >
          <SortAsc className="w-4 h-4" />
          {sortLabels[sortBy]}
          <ChevronDown className="w-3 h-3" />
        </button>
        {showSortMenu && (
          <div className="absolute top-full right-0 mt-2 w-44 bg-card rounded-xl border border-border shadow-xl z-30 overflow-hidden animate-fade-in">
            {(Object.entries(sortLabels) as [SortOption, string][]).map(([key, label]) => (
              <button
                key={key}
                onClick={() => { setSortBy(key); setShowSortMenu(false); }}
                className={`w-full text-left px-4 py-2.5 text-sm transition-colors hover:bg-secondary/60 ${sortBy === key ? "text-primary font-medium" : "text-foreground"}`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      <button
        onClick={() => handleAddTask()}
        className="flex items-center gap-2 px-4 py-2 rounded-xl primary-gradient text-primary-foreground font-semibold text-sm hover:opacity-90 transition-all shadow-md"
      >
        <Plus className="w-4 h-4" />
        New
      </button>
    </div>
  );

  return (
    <div className="flex flex-col h-full" onClick={() => { if (showFilters) setShowFilters(false); if (showSortMenu) setShowSortMenu(false); }}>
      <div className="px-6 pt-6 pb-4 space-y-4" onClick={e => e.stopPropagation()}>
        <PageHeader
          title={activeWorkspace !== "All" ? `${activeWorkspace} Dashboard` : "Dashboard"}
          tabs={tabs}
          customActions={headerActions}
        />
      </div>

      {/* Board */}
      <div className="flex-1 px-6 overflow-hidden">
        <KanbanBoard
          onAddTask={handleAddTask}
          activeTab={activeTab}
          priorityFilter={priorityFilter}
          statusFilter={statusFilter}
          assigneeFilter={assigneeFilter}
          sortBy={sortBy}
          globalSearch={globalSearch}
          departmentFilter={activeDepartmentFilter}
        />
      </div>

      {/* Modals */}
      <CreateTaskModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        defaultStatus={defaultStatus}
      />
      <TaskDetailPanel />
    </div>
  );
};

export default Dashboard;
