import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { MessageCircle, Paperclip, SmilePlus } from "lucide-react";
import { motion } from "framer-motion";
import type { Task } from "@/types";
import { PriorityBadge } from "@/components/shared/Badges";
import { AvatarGroup } from "@/components/shared/UserAvatar";
import { useAppStore } from "@/store/useAppStore";

const EMOJI_OPTIONS = ["👍", "❤️", "🎉", "🔥", "👀", "💯", "👏", "😊", "😰", "🥶", "🤩", "💪", "😂", "🙌", "✅"];

interface KanbanCardProps {
  task: Task;
  overlay?: boolean;
}

export function KanbanCard({ task, overlay }: KanbanCardProps) {
  const { setSelectedTask, setTaskDetailOpen, addReaction, removeReaction, currentUser } = useAppStore();
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.taskId });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const handleClick = (e: React.MouseEvent) => {
    if (isDragging) return;
    setSelectedTask(task);
    setTaskDetailOpen(true);
  };

  // Group reactions by emoji
  const reactionGroups = (task.reactions || []).reduce<Record<string, { count: number; reactionIds: string[]; userReacted: boolean }>>((acc, r) => {
    if (!acc[r.emoji]) acc[r.emoji] = { count: 0, reactionIds: [], userReacted: false };
    acc[r.emoji].count++;
    acc[r.emoji].reactionIds.push(r.reactionId);
    if (r.userId === currentUser.userId) acc[r.emoji].userReacted = true;
    return acc;
  }, {});

  const handleEmojiClick = (emoji: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const group = reactionGroups[emoji];
    if (group?.userReacted) {
      // Remove user's reaction
      const userReaction = (task.reactions || []).find(r => r.emoji === emoji && r.userId === currentUser.userId);
      if (userReaction) removeReaction(task.taskId, userReaction.reactionId);
    } else {
      addReaction(task.taskId, emoji);
    }
    setShowEmojiPicker(false);
  };

  return (
    <div ref={setNodeRef} style={style} className="group" {...attributes} {...listeners}>
      <motion.div
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        onClick={handleClick}
        className={`bg-card rounded-xl p-4 card-shadow hover:card-hover-shadow transition-all cursor-grab active:cursor-grabbing border border-transparent hover:border-primary/10 ${
          overlay ? "rotate-2 scale-105 shadow-2xl" : ""
        }`}
      >
        {/* Priority */}
        <div className="flex items-start justify-between mb-2">
          <PriorityBadge priority={task.priority} />
        </div>

        {/* Title */}
        <h3 className="font-semibold text-foreground text-sm leading-snug mb-1">
          {task.title}
        </h3>

        {/* Description */}
        <p className="text-muted-foreground text-xs leading-relaxed line-clamp-2 mb-3">
          {task.description}
        </p>

        {/* Emoji Reactions */}
        {(Object.keys(reactionGroups).length > 0 || true) && (
          <div className="flex items-center gap-1.5 flex-wrap mb-3">
            {Object.entries(reactionGroups).map(([emoji, group]) => (
              <button
                key={emoji}
                onClick={e => handleEmojiClick(emoji, e)}
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md text-xs transition-all ${
                  group.userReacted
                    ? "bg-primary/15 border border-primary/30"
                    : "bg-secondary border border-transparent hover:border-border"
                }`}
              >
                <span>{emoji}</span>
                <span className="text-muted-foreground font-medium">{group.count}</span>
              </button>
            ))}
            <div className="relative">
              <button
                onClick={e => { e.stopPropagation(); setShowEmojiPicker(v => !v); }}
                className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-all"
                title="Add reaction"
              >
                <SmilePlus className="w-3.5 h-3.5" />
              </button>
              {showEmojiPicker && (
                  <div
                    className="absolute bottom-full left-0 mb-1 flex gap-1 flex-wrap bg-card rounded-lg border border-border shadow-xl p-1.5 z-20 w-48"
                  onClick={e => e.stopPropagation()}
                >
                  {EMOJI_OPTIONS.map(emoji => (
                    <button
                      key={emoji}
                      onClick={e => handleEmojiClick(emoji, e)}
                      className="text-sm hover:scale-125 transition-transform p-0.5"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between">
          <AvatarGroup users={task.assignees || []} max={3} size="sm" />
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <MessageCircle className="w-3.5 h-3.5" />
              {task.comments?.length || 0}
            </span>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Paperclip className="w-3.5 h-3.5" />
              {task.attachments?.length || 0}
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
