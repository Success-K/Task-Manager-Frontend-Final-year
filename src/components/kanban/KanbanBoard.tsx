import { useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  closestCorners,
} from "@dnd-kit/core";
import { useAppStore } from "@/store/useAppStore";
import { KanbanColumn } from "./KanbanColumn";
import { KanbanCard } from "./KanbanCard";
import type { Task, TaskPriority, TaskStatus } from "@/types";

type SortOption = "newest" | "oldest" | "priority" | "due_date";

const COLUMNS: Array<{
  id: string;
  title: string;
  status: TaskStatus;
  dotColor: string;
  headerColor: string;
  badgeColor: string;
}> = [
  { id: "col-todo", title: "Todo", status: "Todo", dotColor: "#9CA3AF", headerColor: "#6B7280", badgeColor: "#6B7280" },
  { id: "col-inprogress", title: "In Progress", status: "In Progress", dotColor: "#A78BFA", headerColor: "#5B21B6", badgeColor: "#5B21B6" },
  { id: "col-review", title: "Review", status: "Review", dotColor: "#FCD34D", headerColor: "#D97706", badgeColor: "#D97706" },
  { id: "col-completed", title: "Completed", status: "Completed", dotColor: "#6EE7B7", headerColor: "#059669", badgeColor: "#059669" },
  { id: "col-blocked", title: "Blocked", status: "Blocked", dotColor: "#FCA5A5", headerColor: "#DC2626", badgeColor: "#DC2626" },
];

interface KanbanBoardProps {
  onAddTask: (status?: TaskStatus) => void;
  activeTab?: string;
  priorityFilter?: TaskPriority | "All";
  statusFilter?: TaskStatus | "All";
  assigneeFilter?: string;
  sortBy?: SortOption;
  globalSearch?: string;
  departmentFilter?: string;
}

const PRIORITY_ORDER: Record<TaskPriority, number> = { High: 0, Medium: 1, Low: 2 };

export function KanbanBoard({
  onAddTask,
  activeTab = "By Status",
  priorityFilter = "All",
  statusFilter = "All",
  assigneeFilter = "All",
  sortBy = "newest",
  globalSearch = "",
  departmentFilter = "All",
}: KanbanBoardProps) {
  const { tasks, moveTask, activeWorkspace, currentUser } = useAppStore();
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const isEmployee = currentUser?.role === "Employee";
  const employeeDept = currentUser?.department.departmentId;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  // Apply workspace filter first, then other filters
  console.log("employee department", employeeDept)
  const filteredTasks = tasks.filter(task => {
    const taskWs =  task.assignees?.[0]?.departmentId;

    // Employees: hard-restrict to their own department's tasks
    if (isEmployee) {
      if (!employeeDept) return false;
      if (taskWs !== employeeDept) return false;
    }

    // Workspace/department filter
    if (activeWorkspace !== "All") {
      if (taskWs && taskWs !== activeWorkspace) return false;
      if (!taskWs) return false;
    }

    // Department filter from sidebar (Admin/Manager)
    if (departmentFilter !== "All") {
      const assigneeDeptIds = task.assignees?.map(a => a.departmentId) || [];
      if (!assigneeDeptIds.includes(departmentFilter)) return false;
    }

    const matchesPriority = priorityFilter === "All" || task.priority === priorityFilter;
    const matchesStatus = statusFilter === "All" || task.status === statusFilter;
    const matchesAssignee = assigneeFilter === "All" || task.assignees?.some(a => a.userId === assigneeFilter);
    const q = globalSearch.toLowerCase();
    const matchesSearch = !q || task.title.toLowerCase().includes(q) || task.description.toLowerCase().includes(q) || task.assignees?.some(a => `${a.firstName} ${a.lastName}`.toLowerCase().includes(q));
    return matchesPriority && matchesStatus && matchesAssignee && matchesSearch;
  });

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    switch (sortBy) {
      case "newest": return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case "oldest": return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      case "priority": return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      case "due_date": {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      default: return 0;
    }
  });

  const getColumnsForTab = () => {
    if (activeTab === "Tasks Due") {
      return [...COLUMNS].sort((colA, colB) => {
        const tasksA = sortedTasks.filter(t => t.columnId === colA.id && t.dueDate);
        const tasksB = sortedTasks.filter(t => t.columnId === colB.id && t.dueDate);
        const soonestA = tasksA.length ? Math.min(...tasksA.map(t => new Date(t.dueDate!).getTime())) : Infinity;
        const soonestB = tasksB.length ? Math.min(...tasksB.map(t => new Date(t.dueDate!).getTime())) : Infinity;
        return soonestA - soonestB;
      });
    }
    if (activeTab === "By Total Tasks") {
      return [...COLUMNS].sort((colA, colB) =>
        sortedTasks.filter(t => t.columnId === colB.id).length -
        sortedTasks.filter(t => t.columnId === colA.id).length
      );
    }
    if (activeTab === "Tasks Completed") {
      return [...COLUMNS].sort((colA) =>
        colA.status === "Completed" || colA.status === "Done" ? -1 : 1
      );
    }
    return COLUMNS;
  };

  const columns = getColumnsForTab();

  const getTasksForColumn = (columnId: string) =>
    sortedTasks.filter(t => t.columnId === columnId);

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find(t => t.taskId === event.active.id);
    setActiveTask(task || null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;
    const activeTask = tasks.find(t => t.taskId === active.id);
    if (!activeTask) return;
    const overColumn = COLUMNS.find(c => c.id === over.id);
    if (overColumn && activeTask.columnId !== overColumn.id) {
      moveTask(activeTask.taskId, overColumn.status);
      return;
    }
    const overTask = tasks.find(t => t.taskId === over.id);
    if (overTask && activeTask.columnId !== overTask.columnId) {
      moveTask(activeTask.taskId, overTask.status);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;
    const activeTask = tasks.find(t => t.taskId === active.id);
    if (!activeTask) return;
    const overColumn = COLUMNS.find(c => c.id === over.id);
    if (overColumn) {
      moveTask(activeTask.taskId, overColumn.status);
      return;
    }
    const overTask = tasks.find(t => t.taskId === over.id);
    if (overTask && activeTask.columnId !== overTask.columnId) {
      moveTask(activeTask.taskId, overTask.status);
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-6 scrollbar-thin">
        {columns.map(column => (
          <KanbanColumn
            key={column.id}
            column={column}
            tasks={getTasksForColumn(column.id)}
            onAddTask={() => onAddTask(column.status)}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask && <KanbanCard task={activeTask} overlay />}
      </DragOverlay>
    </DndContext>
  );
}