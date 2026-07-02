import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import type { Task, TaskStatus } from "@/types";
import { KanbanCard } from "./KanbanCard";

interface ColumnConfig {
  id: string;
  title: string;
  status: TaskStatus;
  dotColor: string;
  headerColor: string;
  badgeColor: string;
}

interface KanbanColumnProps {
  column: ColumnConfig;
  tasks: Task[];
  onAddTask?: () => void;
}

export function KanbanColumn({ column, tasks, onAddTask }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });

  return (
    <div className="flex flex-col w-72 flex-shrink-0">
      {/* Column Header */}
      <div
        className="flex items-center justify-between px-3 py-2.5 rounded-t-xl mb-2"
        style={{ backgroundColor: column.headerColor }}
      >
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: column.dotColor }}
          />
          <span className="font-semibold text-sm text-white">{column.title}</span>
          <span
            className="text-xs font-medium px-1.5 py-0.5 rounded-md"
            style={{ backgroundColor: "rgba(255,255,255,0.25)", color: "white" }}
          >
            {tasks.length}
          </span>
        </div>
        <button
          onClick={onAddTask}
          className="w-6 h-6 rounded-md bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
        >
          <Plus className="w-4 h-4 text-white" />
        </button>
      </div>

      {/* Cards Area */}
      <SortableContext
        items={tasks.map(t => t.taskId)}
        strategy={verticalListSortingStrategy}
      >
        <div
          ref={setNodeRef}
          className={`flex-1 space-y-3 px-0.5 kanban-scroll min-h-[120px] rounded-b-xl transition-colors pb-2 ${
            isOver ? "bg-primary/5 ring-2 ring-primary/20 rounded-xl" : ""
          }`}
        >
          <AnimatePresence>
            {tasks.map(task => (
              <KanbanCard key={task.taskId} task={task} />
            ))}
          </AnimatePresence>
          {tasks.length === 0 && (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground/50 text-xs rounded-xl border-2 border-dashed border-border">
              <span>Drop tasks here</span>
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  );
}
