/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, ArrowLeft, CheckCircle, Mic, Play, Pause, Paperclip, MessageCircle,
  Calendar, Flag, User, Clock, Trash2, Download, UserPlus, Search,
  Save, Edit3, StopCircle, Building2
} from "lucide-react";
import { format } from "date-fns";
import { useAppStore } from "@/store/useAppStore";
import type { TaskPriority, TaskStatus } from "@/types";
import { PriorityBadge, StatusBadge } from "@/components/shared/Badges";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { attachmentsApi } from "@/api/attachments";
import { toast } from "@/hooks/use-toast";

const PRIORITIES: TaskPriority[] = ["High", "Medium", "Low"];
const STATUSES: TaskStatus[] = ["Todo", "In Progress", "Review", "Completed", "Blocked", "Done"];

// Waveform visualization
function VoiceWaveform({ isPlaying }: { isPlaying: boolean }) {
  const bars = [3, 6, 9, 12, 8, 14, 10, 7, 11, 9, 6, 13, 8, 5, 10, 12, 7, 9, 4, 8, 11, 6, 9, 7, 10];
  return (
    <div className="flex items-center gap-0.5 h-8">
      {bars.map((h, i) => (
        <div
          key={i}
          className={`w-1 rounded-full transition-all ${isPlaying ? "wave-bar" : ""}`}
          style={{
            height: `${h * 2}px`,
            backgroundColor: "hsl(var(--primary))",
            opacity: isPlaying ? 0.8 : 0.5,
            animationDelay: `${i * 0.05}s`,
          }}
        />
      ))}
    </div>
  );
}

// Voice recorder component
function VoiceRecorder({ onRecorded }: { onRecorded: (url: string, duration: string, blob: Blob) => void }) {
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const secondsRef = useRef(0);

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      secondsRef.current = 0;
      mr.ondataavailable = e => chunksRef.current.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        const finalSecs = secondsRef.current;
        const mins = Math.floor(finalSecs / 60);
        const secs = finalSecs % 60;
        onRecorded(url, `${mins}:${secs.toString().padStart(2, "0")}`, blob);
        stream.getTracks().forEach(t => t.stop());
        setSeconds(0);
      };
      mr.start();
      mediaRef.current = mr;
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        secondsRef.current += 1;
        setSeconds(s => s + 1);
      }, 1000);
    } catch {
      alert("Microphone access denied.");
    }
  };

  const stop = () => {
    mediaRef.current?.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRecording(false);
  };

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return (
    <div className="flex items-center gap-3">
      {isRecording ? (
        <>
          <button
            type="button"
            onClick={stop}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive text-xs font-medium hover:bg-destructive/20 transition-colors"
          >
            <StopCircle className="w-3.5 h-3.5" />
            Stop ({mins}:{secs.toString().padStart(2, "0")})
          </button>
          <span className="flex items-center gap-1.5 text-xs text-destructive animate-pulse">
            <span className="w-2 h-2 rounded-full bg-destructive" />
            Recording...
          </span>
        </>
      ) : (
        <button
          type="button"
          onClick={start}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors"
        >
          <Mic className="w-3.5 h-3.5" />
          Record Voice Note
        </button>
      )}
    </div>
  );
}

export function TaskDetailPanel() {
  const { selectedTask, isTaskDetailOpen, setTaskDetailOpen, setSelectedTask, updateTask, addComment, deleteComment, uploadAttachment, deleteAttachment, deleteTask, currentUser, users, addAssignee, removeAssignee, workspaces } = useAppStore();
  // const availableDepartments = workspaces.filter(w => w.name !== "All");
  const [isPlaying, setIsPlaying] = useState(false);
  const [comment, setComment] = useState("");
  const [localStatus, setLocalStatus] = useState<TaskStatus | null>(null);
  const [localPriority, setLocalPriority] = useState<TaskPriority | null>(null);
  const [showAddAssignee, setShowAddAssignee] = useState(false);
  const [assigneeSearch, setAssigneeSearch] = useState("");
  const addAssigneeRef = useRef<HTMLDivElement>(null);

  // Edit mode state
  const [isEditMode, setIsEditMode] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editPriority, setEditPriority] = useState<TaskPriority>("Medium");
  const [editStatus, setEditStatus] = useState<TaskStatus>("Todo");
  const [editVoiceNoteUrl, setEditVoiceNoteUrl] = useState<string | undefined>(undefined);
  const [editVoiceNoteFile, setEditVoiceNoteFile] = useState<Blob | File | undefined>(undefined);
  const [editVoiceDuration, setEditVoiceDuration] = useState("0:00");
  const [editDepartment, setEditDepartment] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const todayStr = new Date().toISOString().split("T")[0];

  const handleDownloadAttachment = async (attachmentId: string, name: string) => {
    try {
      const res = await attachmentsApi.download(attachmentId);
      const blob = res.data instanceof Blob ? res.data : new Blob([res.data as any]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e: any) {
      console.error("Download failed", e);
      toast({ title: "Download failed", description: e?.message || "Could not download file", variant: "destructive" });
    }
  };

  const isAdmin = currentUser.role === "Admin";
  const isManager = currentUser.role === "Manager";
  const task = selectedTask;
  const status = localStatus || task?.status || "Todo";
  const priority = localPriority || task?.priority || "Medium";

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (addAssigneeRef.current && !addAssigneeRef.current.contains(e.target as Node)) {
        setShowAddAssignee(false);
        setAssigneeSearch("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (task) {
      setEditTitle(task.title);
      setEditDescription(task.description);
      setEditDueDate(task.dueDate ? task.dueDate.split("T")[0] : "");
      setEditPriority(task.priority);
      setEditStatus(task.status);
      setEditVoiceNoteUrl(task.voiceNoteUrl);
      setEditVoiceNoteFile(undefined);
      setEditVoiceDuration("0:00");
      if (task.voiceNoteUrl) {
        const probe = new Audio();
        probe.preload = "metadata";
        probe.src = task.voiceNoteUrl;
        probe.addEventListener("loadedmetadata", () => {
          const secs = probe.duration;
          if (isFinite(secs) && secs > 0) {
            const m = Math.floor(secs / 60);
            const s = Math.floor(secs % 60);
            setEditVoiceDuration(`${m}:${s.toString().padStart(2, "0")}`);
          }
        });
      }
      setEditDepartment(task.departmentId || "");
      setIsEditMode(false);
      setIsPlaying(false);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    }
  }, [task?.taskId]);

  const handleClose = () => {
    setTaskDetailOpen(false);
    setSelectedTask(null);
    setLocalStatus(null);
    setLocalPriority(null);
    setShowAddAssignee(false);
    setAssigneeSearch("");
    setIsEditMode(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
  };

  const handleSave = () => {
    if (!task) return;
    updateTask(task.taskId, {
      title: editTitle,
      description: editDescription,
      dueDate: editDueDate || undefined,
      priority: editPriority,
      status: editStatus,
      assignees: task.assignees,
      columnId: statusToColumnId(editStatus),
      hasVoiceNote: !!(editVoiceNoteFile || editVoiceNoteUrl),
      voiceNoteUrl: editVoiceNoteUrl,
      departmentId: editDepartment || undefined,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ...(editVoiceNoteFile ? { voiceNoteFile: editVoiceNoteFile } as any : {}),
    });
    setEditVoiceNoteFile(undefined);
    setLocalStatus(editStatus);
    setLocalPriority(editPriority);
    setIsEditMode(false);
  };

  const statusToColumnId = (s: TaskStatus): string => {
    const map: Record<TaskStatus, string> = {
      "Todo": "col-todo", "In Progress": "col-inprogress", "Review": "col-review",
      "Completed": "col-completed", "Blocked": "col-blocked", "Done": "col-done",
    };
    return map[s];
  };

  const handleStatusChange = (newStatus: TaskStatus) => {
    setLocalStatus(newStatus);
    if (task) updateTask(task.taskId, { status: newStatus, columnId: statusToColumnId(newStatus) });
  };

  const handlePriorityChange = (newPriority: TaskPriority) => {
    setLocalPriority(newPriority);
    if (task) updateTask(task.taskId, { priority: newPriority });
  };

  const handleMarkComplete = () => {
    if (task) {
      updateTask(task.taskId, { status: "Completed", columnId: "col-completed" });
      setLocalStatus("Completed");
    }
  };

  const handleSendComment = () => {
    if (comment.trim() && task) {
      addComment(task.taskId, comment.trim());
      setComment("");
    }
  };

  const handleDelete = () => {
    if (task) {
      deleteTask(task.taskId);
      handleClose();
    }
  };

  const handleVoiceFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setEditVoiceNoteUrl(url);
      setEditVoiceNoteFile(file);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setIsPlaying(false);
      const audio = new Audio(url);
      audio.onloadedmetadata = () => {
        const d = audio.duration;
        const m = Math.floor(d / 60);
        const s = Math.floor(d % 60);
        setEditVoiceDuration(`${m}:${s.toString().padStart(2, "0")}`);
      };
    }
  };

  const handleDeleteVoiceNote = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
    setEditVoiceNoteUrl(undefined);
    setEditVoiceNoteFile(undefined);
    setEditVoiceDuration("0:00");
    if (task && !isEditMode) {
      // Immediately save removal
      updateTask(task.taskId, { hasVoiceNote: false, voiceNoteUrl: undefined });
    }
  };

  const togglePlayback = () => {
    const url = editVoiceNoteUrl || task?.voiceNoteUrl;
    if (!url || url === "#") {
      setIsPlaying(p => !p);
      return;
    }
    if (!audioRef.current || audioRef.current.src !== url) {
      if (audioRef.current) audioRef.current.pause();
      audioRef.current = new Audio(url);
      audioRef.current.onended = () => setIsPlaying(false);
    }
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const hasVoice = !!(editVoiceNoteUrl || task?.voiceNoteUrl);

  return (
    <AnimatePresence>
      {isTaskDetailOpen && task && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.3 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-foreground z-40"
          />

          <motion.div
            initial={{ x: "100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="fixed right-0 top-0 h-full w-full max-w-2xl bg-background z-50 overflow-y-auto shadow-2xl scrollbar-thin"
          >
            {/* Top Bar */}
            <div className="sticky top-0 bg-background/95 backdrop-blur border-b border-border px-6 py-3 flex items-center justify-between z-10">
              <button
                onClick={handleClose}
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Dashboard
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleDelete}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                {!isEditMode && (
                  <button
                    onClick={() => setIsEditMode(true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl border border-primary/40 text-primary text-sm font-semibold hover:bg-primary/10 transition-all"
                  >
                    <Edit3 className="w-4 h-4" />
                    Edit Task
                  </button>
                )}
                {isEditMode && (
                  <>
                    <button
                      onClick={() => setIsEditMode(false)}
                      className="px-3 py-2 rounded-xl border border-border text-muted-foreground text-sm font-medium hover:bg-secondary transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSave}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl primary-gradient text-primary-foreground text-sm font-semibold hover:opacity-90 transition-all shadow-md"
                    >
                      <Save className="w-4 h-4" />
                      Save
                    </button>
                  </>
                )}

                {!isEditMode && (
                  <button
                    onClick={handleMarkComplete}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all"
                    style={{ backgroundColor: "#10B981", color: "white" }}
                  >
                    <CheckCircle className="w-4 h-4" />
                    Mark as Complete
                  </button>
                )}
              </div>
            </div>

            <div className="p-6 grid grid-cols-3 gap-6">
              {/* LEFT - Main Content */}
              <div className="col-span-2 space-y-5">
                {/* Title + Badges */}
                <div className="bg-card rounded-xl p-5 border border-border">
                  {isEditMode ? (
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1 block">Task Title</label>
                        <input
                          value={editTitle}
                          onChange={e => setEditTitle(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-foreground text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <h1 className="text-xl font-bold text-foreground mb-3">{task.title}</h1>
                      <div className="flex items-center gap-2">
                        <PriorityBadge priority={task.priority} size="md" />
                        <StatusBadge status={task.status} size="md" />
                      </div>
                    </>
                  )}
                </div>

                {/* Voice Note */}
                {(hasVoice || isEditMode) && (
                  <div className="bg-card rounded-xl p-5 border border-border">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Mic className="w-5 h-5 text-primary" />
                        <h3 className="font-semibold text-foreground">Voice Instruction</h3>
                      </div>
                      {/* Delete voice note button */}
                      {hasVoice && (
                        <button
                          onClick={handleDeleteVoiceNote}
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      )}
                    </div>

                    {hasVoice && (
                      <div className="bg-primary/10 rounded-xl p-4 flex items-center gap-4 mb-3">
                        <button
                          onClick={togglePlayback}
                          className="w-10 h-10 rounded-full primary-gradient flex items-center justify-center flex-shrink-0 hover:opacity-90 transition-opacity"
                        >
                          {isPlaying ? (
                            <Pause className="w-4 h-4 text-primary-foreground" />
                          ) : (
                            <Play className="w-4 h-4 text-primary-foreground ml-0.5" />
                          )}
                        </button>
                        <VoiceWaveform isPlaying={isPlaying} />
                        <span className="text-xs text-muted-foreground ml-auto">{editVoiceDuration}</span>
                      </div>
                    )}

                    {isEditMode && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 flex-wrap">
                          <VoiceRecorder onRecorded={(url, dur, blob) => {
                            if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
                            setIsPlaying(false);
                            setEditVoiceNoteUrl(url);
                            setEditVoiceNoteFile(blob);
                            setEditVoiceDuration(dur);
                          }} />
                          <span className="text-xs text-muted-foreground">or</span>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border text-muted-foreground text-xs font-medium hover:bg-secondary transition-colors"
                          >
                            <Paperclip className="w-3.5 h-3.5" />
                            Upload Audio File
                          </button>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="audio/*"
                            onChange={handleVoiceFileUpload}
                            className="hidden"
                          />
                        </div>
                        {editVoiceNoteUrl && (
                          <div className="flex items-center gap-2 text-xs text-green-600 font-medium">
                            <CheckCircle className="w-3.5 h-3.5" />
                            Voice note ready
                          </div>
                        )}
                      </div>
                    )}

                    {/* Auto transcription */}
                    {/* {hasVoice && !isEditMode && (
                      <div className="mt-3">
                        <p className="text-xs font-medium text-muted-foreground mb-1.5">Auto-Transcription</p>
                        <p className="text-sm text-foreground leading-relaxed">
                          Hey team, for this landing page design, I want us to focus on a clean, minimal aesthetic.
                          Make sure we highlight the three main features prominently above the fold. Use our brand
                          colors — purple and white — and keep the design modern with lots of whitespace.
                        </p>
                      </div>
                    )} */}
                  </div>
                )}

                {/* Description */}
                <div className="bg-card rounded-xl p-5 border border-border">
                  <h3 className="font-semibold text-foreground mb-2">Description</h3>
                  {isEditMode ? (
                    <textarea
                      value={editDescription}
                      onChange={e => setEditDescription(e.target.value)}
                      rows={4}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all resize-none"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground leading-relaxed">{task.description}</p>
                  )}
                </div>

                {/* Attachments */}
                <div className="bg-card rounded-xl p-5 border border-border">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Paperclip className="w-4 h-4 text-muted-foreground" />
                      <h3 className="font-semibold text-foreground">Attachments</h3>
                      <span className="text-xs text-muted-foreground">({task.attachments?.length || 0})</span>
                    </div>
                    <button
                      onClick={() => attachmentInputRef.current?.click()}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      Attach File
                    </button>
                    <input
                      ref={attachmentInputRef}
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f && task) uploadAttachment(task.taskId, f);
                        if (attachmentInputRef.current) attachmentInputRef.current.value = "";
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    {(task.attachments?.length || 0) === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-2">No attachments yet</p>
                    )}
                    {task.attachments?.map(att => (
                      <div
                        key={att.attachmentId}
                        className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-secondary/50 transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-lg primary-gradient flex items-center justify-center">
                          <Paperclip className="w-4 h-4 text-primary-foreground" />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadAttachment(att.attachmentId, att.name)}
                          className="text-sm text-foreground flex-1 truncate hover:underline text-left"
                        >
                          {att.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadAttachment(att.attachmentId, att.name)}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
                          title="Download"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => task && deleteAttachment(task.taskId, att.attachmentId)}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all opacity-0 group-hover:opacity-100"
                          title="Delete attachment"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>


                {/* Comments */}
                <div className="bg-card rounded-xl p-5 border border-border">
                  <div className="flex items-center gap-2 mb-4">
                    <MessageCircle className="w-4 h-4 text-muted-foreground" />
                    <h3 className="font-semibold text-foreground">Comments</h3>
                    <span className="text-xs text-muted-foreground">({task.comments?.length || 0})</span>
                  </div>

                  <div className="space-y-4 mb-4">
                    {task.comments?.map(c => {
                      // console.log("comments....of task..",c)
                      const canDelete = isAdmin || isManager || c.userId === currentUser.userId;
                      const commentUser = c.user || users.find(u => u.userId === c.userId);
                      return (
                        <div key={c.commentId} className="flex gap-3 group">
                          <UserAvatar user={commentUser} size="sm" />
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-sm font-medium text-foreground">
                                {commentUser?.firstName} {commentUser?.lastName}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {format(new Date(c.createdAt), "M/d/yyyy")}
                              </span>
                              {canDelete && (
                                <button
                                  onClick={() => task && deleteComment(task.taskId, c.commentId)}
                                  className="ml-auto p-1 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all opacity-0 group-hover:opacity-100"
                                  title="Delete comment"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground leading-relaxed">{c.content}</p>
                          </div>
                        </div>
                      );
                    })}
                    {(task.comments?.length || 0) === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-4">No comments yet</p>
                    )}
                  </div>

                  {/* Comment Input */}
                  <div className="flex gap-3">
                    <UserAvatar user={currentUser} size="sm" />
                    <div className="flex-1 flex gap-2">
                      <input
                        value={comment}
                        onChange={e => setComment(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && handleSendComment()}
                        placeholder="Add a comment..."
                        className="flex-1 px-3 py-2.5 rounded-xl border border-border bg-secondary/50 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                      />
                      <button
                        onClick={handleSendComment}
                        disabled={!comment.trim()}
                        className="px-4 py-2.5 rounded-xl primary-gradient text-primary-foreground text-sm font-medium hover:opacity-90 disabled:opacity-40 transition-all"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT - Meta */}
              <div className="space-y-4">
                {/* Assignee */}
                <div className="bg-card rounded-xl p-4 border border-border">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-medium text-muted-foreground">
                        Assignees ({task.assignees?.length || 0})
                      </span>
                    </div>
                    {(
                      <button
                        onClick={() => setShowAddAssignee(v => !v)}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
                        title="Add assignee"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Add
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {(task.assignees?.length || 0) === 0 && (
                      <p className="text-sm text-muted-foreground">Unassigned</p>
                    )}
                    {task.assignees?.map(u => (
                      <div key={u.userId} className="flex items-center gap-2 group">
                        <UserAvatar user={u} size="sm" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{u.firstName} {u.lastName}</p>
                          <p className="text-xs text-muted-foreground truncate">{u.title || "Team Member"}</p>
                        </div>
                        {(
                          <button
                          onClick={() => {
                            const newAssignees = (task.assignees || []).filter(a => a.userId !== u.userId);
                            removeAssignee(task.taskId, u.userId);
                            updateTask(task.taskId, { assignees: newAssignees });
                          }}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all flex-shrink-0"
                            title={`Unassign ${u.firstName}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {showAddAssignee && (
                    <div ref={addAssigneeRef} className="mt-3 rounded-xl border border-border bg-background shadow-lg z-10 overflow-hidden">
                      <div className="flex items-center gap-2 px-3 py-2 border-b border-border">
                        <Search className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                        <input
                          autoFocus
                          value={assigneeSearch}
                          onChange={e => setAssigneeSearch(e.target.value)}
                          placeholder="Search users..."
                          className="flex-1 text-sm bg-transparent text-foreground placeholder-muted-foreground focus:outline-none"
                        />
                      </div>
                      <div className="max-h-44 overflow-y-auto">
                        {users
                          .filter(u =>
                            u.isActive &&
                            !task.assignees?.some(a => a.userId === u.userId) &&
                            `${u.firstName} ${u.lastName}`.toLowerCase().includes(assigneeSearch.toLowerCase())
                          )
                          .map(u => (
                            <button
                              key={u.userId}
                              onClick={() => {
                                const newAssignees = [...(task.assignees || []), u];
                                addAssignee(task.taskId, u);
                                updateTask(task.taskId, { assignees: newAssignees });
                                setAssigneeSearch("");
                                setShowAddAssignee(false);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 hover:bg-secondary/60 transition-colors text-left"
                            >
                              <UserAvatar user={u} size="sm" />
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-foreground truncate">{u.firstName} {u.lastName}</p>
                                <p className="text-xs text-muted-foreground truncate">{u.title || u.departmentId}</p>
                              </div>
                            </button>
                          ))}
                        {users.filter(u =>
                          u.isActive &&
                          !task.assignees?.some(a => a.userId === u.userId) &&
                          `${u.firstName} ${u.lastName}`.toLowerCase().includes(assigneeSearch.toLowerCase())
                        ).length === 0 && (
                          <p className="text-sm text-muted-foreground text-center py-3">No users found</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Due Date */}
                <div className="bg-card rounded-xl p-4 border border-border">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-muted-foreground">Due Date</span>
                  </div>
                  {isEditMode ? (
                    <input
                      type="date"
                      value={editDueDate}
                      min={todayStr}
                      onChange={e => setEditDueDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                    />
                  ) : (
                    <p className="text-sm text-foreground">
                      {task.dueDate ? format(new Date(task.dueDate), "EEEE, MMMM d, yyyy") : "No due date"}
                    </p>
                  )}
                </div>

                {/* Priority */}
                <div className="bg-card rounded-xl p-4 border border-border">
                  <div className="flex items-center gap-2 mb-2">
                    <Flag className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-muted-foreground">Priority</span>
                  </div>
                  {isEditMode ? (
                    <select
                      value={editPriority}
                      onChange={e => setEditPriority(e.target.value as TaskPriority)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                    >
                      {PRIORITIES.map(p => (
                        <option key={p} value={p}>{p} Priority</option>
                      ))}
                    </select>
                  ) : (
                    <select
                      value={priority}
                      onChange={e => handlePriorityChange(e.target.value as TaskPriority)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                    >
                      {PRIORITIES.map(p => (
                        <option key={p} value={p}>{p} Priority</option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Status */}
                <div className="bg-card rounded-xl p-4 border border-border">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-muted-foreground">Status</span>
                  </div>
                  {isEditMode ? (
                    <select
                      value={editStatus}
                      onChange={e => setEditStatus(e.target.value as TaskStatus)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                    >
                      {STATUSES.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  ) : (
                    <select
                      value={status}
                      onChange={e => handleStatusChange(e.target.value as TaskStatus)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                    >
                      {STATUSES.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Department */}
                {/*
                <div className="bg-card rounded-xl p-4 border border-border">
                  <div className="flex items-center gap-2 mb-2">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-muted-foreground">Department</span>
                  </div>
                  {isEditMode ? (
                    <select
                      value={editDepartment}
                      onChange={e => setEditDepartment(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                    >
                      <option value="" disabled>Select a department</option>
                      {availableDepartments.map(d => (
                        <option key={d.departmentId} value={d.departmentId}>{d.name}</option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-sm text-foreground">{task.departmentId || "—"}</p>
                  )}
                </div> */}

                {/* Activity */}
                {(task.activities?.length || 0) > 0 && (
                  <div className="bg-card rounded-xl p-4 border border-border">
                    <h4 className="text-sm font-medium text-foreground mb-3">Activity</h4>
                    <div className="space-y-2">
                      {task.activities?.map(act => (
                        <div key={act.activityId} className="text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            {act.changedByUser?.firstName}
                          </span>{" "}
                          changed {act.actionType.replace("_", " ")} from{" "}
                          <span className="font-medium">{act.oldValue}</span> to{" "}
                          <span className="font-medium">{act.newValue}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}