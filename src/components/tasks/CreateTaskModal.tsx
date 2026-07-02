import { useState, useEffect, useRef } from "react";
import { X, Calendar, Search, UserPlus, Mic, Paperclip, StopCircle, CheckCircle, Play, Pause, FileUp, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/store/useAppStore";
import type { TaskPriority, TaskStatus, User } from "@/types";

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultStatus?: TaskStatus;
}

const PRIORITIES: TaskPriority[] = ["High", "Medium", "Low"];
const STATUSES: TaskStatus[] = ["Todo", "In Progress", "Review", "Completed", "Blocked"];

export function CreateTaskModal({ isOpen, onClose, defaultStatus = "Todo" }: CreateTaskModalProps) {
  const { createTask, users, currentUser, activeWorkspace, workspaces } = useAppStore();

  // Departments available for selection (exclude the "All" pseudo-workspace)
  // const availableDepartments = workspaces.filter(w => w.name !== "All");
  // const defaultDept =
  //   activeWorkspace !== "All"
  //     ? activeWorkspace
  //     : currentUser.departmentId || availableDepartments[0].departmentId || "";

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Medium");
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [dueDate, setDueDate] = useState("");
  // const [department, setDepartment] = useState<string>(defaultDept);

  // Keep department in sync if active workspace changes while modal is open
  // useEffect(() => {
    // setDepartment(defaultDept);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, [activeWorkspace]);

  // Multi-select assignees
  const [assigneeSearch, setAssigneeSearch] = useState("");
  const [selectedAssignees, setSelectedAssignees] = useState<User[]>([]);
  const [showAssigneeDropdown, setShowAssigneeDropdown] = useState(false);
  const assigneeRef = useRef<HTMLDivElement>(null);

  // Voice note
  const [voiceNoteUrl, setVoiceNoteUrl] = useState<string | undefined>(undefined);
  const [voiceNoteFile, setVoiceNoteFile] = useState<Blob | File | undefined>(undefined);
  const [voiceDuration, setVoiceDuration] = useState("0:00");
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const secondsRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Attachments
  const [attachments, setAttachments] = useState<Array<{ file: File; name: string; size: number; type: string; url: string }>>([]);

  useEffect(() => { setStatus(defaultStatus); }, [defaultStatus]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (assigneeRef.current && !assigneeRef.current.contains(e.target as Node)) {
        setShowAssigneeDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const statusToColumnId = (s: TaskStatus) => {
    const map: Record<TaskStatus, string> = {
      "Todo": "col-todo", "In Progress": "col-inprogress", "Review": "col-review",
      "Completed": "col-completed", "Blocked": "col-blocked", "Done": "col-done",
    };
    return map[s];
  };

  const toggleAssignee = (user: User) => {
    setSelectedAssignees(prev =>
      prev.some(u => u.userId === user.userId)
        ? prev.filter(u => u.userId !== user.userId)
        : [...prev, user]
    );
  };

  const removeAssignee = (userId: string) => {
    setSelectedAssignees(prev => prev.filter(u => u.userId !== userId));
  };

  const filteredUsers = users.filter(u =>
    u.isActive &&
    `${u.firstName} ${u.lastName}`.toLowerCase().includes(assigneeSearch.toLowerCase())
  );

  // Recording with ref to track seconds accurately
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      secondsRef.current = 0;
      mr.ondataavailable = e => chunksRef.current.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setVoiceNoteUrl(url);
        setVoiceNoteFile(blob);
        const finalSecs = secondsRef.current;
        setVoiceDuration(`${Math.floor(finalSecs / 60)}:${(finalSecs % 60).toString().padStart(2, "0")}`);
        stream.getTracks().forEach(t => t.stop());
        setRecordSeconds(0);
      };
      mr.start();
      mediaRef.current = mr;
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        secondsRef.current += 1;
        setRecordSeconds(s => s + 1);
      }, 1000);
    } catch {
      alert("Microphone access denied.");
    }
  };

  const stopRecording = () => {
    mediaRef.current?.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRecording(false);
  };

  const handleVoiceFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setVoiceNoteUrl(url);
      setVoiceNoteFile(file);
      if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
      setIsPreviewPlaying(false);
      const audio = new Audio(url);
      audio.onloadedmetadata = () => {
        const d = audio.duration;
        setVoiceDuration(`${Math.floor(d / 60)}:${Math.floor(d % 60).toString().padStart(2, "0")}`);
      };
    }
  };

  const handleDeleteVoiceNote = () => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    setVoiceNoteUrl(undefined);
    setVoiceNoteFile(undefined);
    setVoiceDuration("0:00");
    setIsPreviewPlaying(false);
  };

  const togglePreview = () => {
    if (!voiceNoteUrl) return;
    if (!audioRef.current || audioRef.current.src !== voiceNoteUrl) {
      if (audioRef.current) audioRef.current.pause();
      audioRef.current = new Audio(voiceNoteUrl);
      audioRef.current.onended = () => setIsPreviewPlaying(false);
    }
    if (isPreviewPlaying) {
      audioRef.current.pause();
      setIsPreviewPlaying(false);
    } else {
      audioRef.current.play();
      setIsPreviewPlaying(true);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    createTask({
      departmentId: activeWorkspace !== "All" ? activeWorkspace : (currentUser.departmentId || ""),
      columnId: statusToColumnId(status),
      title,
      description,
      priority,
      status,
      dueDate: dueDate || undefined,
      hasVoiceNote: !!voiceNoteUrl,
      voiceNoteUrl,
      createdBy: currentUser.userId,
      assignees: selectedAssignees,
      attachments: [],
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      attachmentFiles: attachments.map(a => a.file),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      voiceNoteFile,
    } as any);

    // Reset
    setTitle("");
    setDescription("");
    setPriority("Medium");
    setStatus(defaultStatus);
    // setDepartment(defaultDept);
    setSelectedAssignees([]);
    setAssigneeSearch("");
    setDueDate("");
    setVoiceNoteUrl(undefined);
    setVoiceNoteFile(undefined);
    setVoiceDuration("0:00");
    setIsPreviewPlaying(false);
    audioRef.current = null;
    setAttachments([]);
    onClose();
  };

  const recordMins = Math.floor(recordSeconds / 60);
  const recordSecs = recordSeconds % 60;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-foreground/30 backdrop-blur-sm z-40"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed inset-0 flex items-center justify-center z-50 p-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-card rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden max-h-[90vh] overflow-y-auto scrollbar-thin">
              <div className="flex items-center justify-between px-6 py-4 border-b border-border sticky top-0 bg-card z-10">
                <h2 className="text-lg font-semibold text-foreground">Create New Task</h2>
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                {/* Title */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Task Title</label>
                  <input
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="Enter task title"
                    className="w-full px-4 py-3 rounded-xl border border-border bg-secondary/50 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all text-sm"
                    required
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Description</label>
                  <textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Enter task description"
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl border border-border bg-secondary/50 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all text-sm resize-none"
                  />
                </div>

                {/* Priority + Status */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Priority</label>
                    <select
                      value={priority}
                      onChange={e => setPriority(e.target.value as TaskPriority)}
                      className="w-full px-4 py-3 rounded-xl border border-border bg-secondary/50 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all text-sm"
                    >
                      {PRIORITIES.map(p => (
                        <option key={p} value={p}>{p} Priority</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Status</label>
                    <select
                      value={status}
                      onChange={e => setStatus(e.target.value as TaskStatus)}
                      className="w-full px-4 py-3 rounded-xl border border-border bg-secondary/50 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all text-sm"
                    >
                      {STATUSES.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Department */}
                {/*
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Department</label>
                  <select
                    value={department}
                    onChange={e => setDepartment(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-border bg-secondary/50 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all text-sm"
                    required
                  >
                    <option value="" disabled>Select a department</option>
                    {availableDepartments.map(d => (
                      <option key={d.departmentId} value={d.departmentId}>{d.name}</option>
                    ))}
                  </select>
                </div> */}

                {/* Multi-select Assignees */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Assignees</label>
                  {selectedAssignees.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {selectedAssignees.map(u => (
                        <span
                          key={u.userId}
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium"
                        >
                          {u.firstName} {u.lastName}
                          <button
                            type="button"
                            onClick={() => removeAssignee(u.userId)}
                            className="hover:text-destructive transition-colors"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="relative" ref={assigneeRef}>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        value={assigneeSearch}
                        onChange={e => { setAssigneeSearch(e.target.value); setShowAssigneeDropdown(true); }}
                        onFocus={() => setShowAssigneeDropdown(true)}
                        placeholder="Search and select assignees..."
                        className="w-full pl-9 pr-4 py-3 rounded-xl border border-border bg-secondary/50 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all text-sm"
                      />
                      <UserPlus className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    </div>
                    {showAssigneeDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-background rounded-xl border border-border shadow-xl z-20 max-h-48 overflow-y-auto scrollbar-thin">
                        {filteredUsers.length === 0 ? (
                          <p className="text-sm text-muted-foreground text-center py-4">No users found</p>
                        ) : filteredUsers.map(u => {
                          const isSelected = selectedAssignees.some(a => a.userId === u.userId);
                          return (
                            <button
                              key={u.userId}
                              type="button"
                              onClick={() => toggleAssignee(u)}
                              className={`w-full flex items-center gap-3 px-3 py-2.5 hover:bg-secondary/60 transition-colors text-left ${isSelected ? "bg-primary/5" : ""}`}
                            >
                              <div className="w-7 h-7 rounded-full primary-gradient flex items-center justify-center text-xs font-bold text-primary-foreground flex-shrink-0">
                                {u.firstName[0]}{u.lastName[0]}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-foreground truncate">{u.firstName} {u.lastName}</p>
                                <p className="text-xs text-muted-foreground truncate">{u.title || u.departmentId}</p>
                              </div>
                              {isSelected && (
                                <CheckCircle className="w-4 h-4 text-primary flex-shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Due Date */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Due Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="date"
                      value={dueDate}
                      min={new Date().toISOString().split("T")[0]}
                      onChange={e => setDueDate(e.target.value)}
                      className="w-full pl-9 pr-4 py-3 rounded-xl border border-border bg-secondary/50 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all text-sm"
                    />
                  </div>
                </div>

                {/* Attachments */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block flex items-center gap-2">
                    <FileUp className="w-4 h-4 text-primary" />
                    Attachments (Optional)
                  </label>
                  <div className="bg-secondary/40 rounded-xl p-4 border border-border space-y-3">
                    <button
                      type="button"
                      onClick={() => attachmentInputRef.current?.click()}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-border bg-card text-muted-foreground text-sm font-medium hover:bg-secondary hover:border-primary/30 transition-all w-full justify-center"
                    >
                      <Paperclip className="w-4 h-4" />
                      Add files
                    </button>
                    <input
                      ref={attachmentInputRef}
                      type="file"
                      multiple
                      onChange={e => {
                        const files = e.target.files;
                        if (files) {
                          const newAtts = Array.from(files).map(f => ({
                            file: f,
                            name: f.name,
                            size: f.size,
                            type: f.type,
                            url: URL.createObjectURL(f),
                          }));
                          setAttachments(prev => [...prev, ...newAtts]);
                        }
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                    {attachments.length > 0 && (
                      <div className="space-y-2">
                        {attachments.map((att, i) => (
                          <div key={i} className="flex items-center gap-3 p-2 rounded-lg border border-border bg-card">
                            <div className="w-7 h-7 rounded-lg primary-gradient flex items-center justify-center flex-shrink-0">
                              <Paperclip className="w-3.5 h-3.5 text-primary-foreground" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-foreground truncate">{att.name}</p>
                              <p className="text-xs text-muted-foreground">{(att.size / 1024).toFixed(1)} KB</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))}
                              className="p-1 text-muted-foreground hover:text-destructive transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Voice Note */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block flex items-center gap-2">
                    <Mic className="w-4 h-4 text-primary" />
                    Voice Note (Optional)
                  </label>
                  <div className="bg-secondary/40 rounded-xl p-4 border border-border space-y-3">
                    <div className="flex items-center gap-3 flex-wrap">
                      {isRecording ? (
                        <button
                          type="button"
                          onClick={stopRecording}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-destructive/10 text-destructive text-sm font-medium hover:bg-destructive/20 transition-colors"
                        >
                          <StopCircle className="w-4 h-4" />
                          Stop ({recordMins}:{recordSecs.toString().padStart(2, "0")})
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={startRecording}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
                        >
                          <Mic className="w-4 h-4" />
                          Record
                        </button>
                      )}
                      <span className="text-xs text-muted-foreground">or</span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-card text-muted-foreground text-sm font-medium hover:bg-secondary transition-colors"
                      >
                        <Paperclip className="w-4 h-4" />
                        Upload Audio
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="audio/*"
                        onChange={handleVoiceFileUpload}
                        className="hidden"
                      />
                    </div>

                    {isRecording && (
                      <div className="flex items-center gap-2 text-xs text-destructive animate-pulse font-medium">
                        <span className="w-2 h-2 rounded-full bg-destructive" />
                        Recording in progress...
                      </div>
                    )}

                    {voiceNoteUrl && !isRecording && (
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-primary/10">
                        <button
                          type="button"
                          onClick={togglePreview}
                          className="w-8 h-8 rounded-full primary-gradient flex items-center justify-center flex-shrink-0 hover:opacity-90 transition-opacity"
                        >
                          {isPreviewPlaying ? (
                            <Pause className="w-3.5 h-3.5 text-primary-foreground" />
                          ) : (
                            <Play className="w-3.5 h-3.5 text-primary-foreground ml-0.5" />
                          )}
                        </button>
                        <div className="flex-1">
                          <p className="text-xs font-medium text-primary">Voice note ready</p>
                          <p className="text-xs text-muted-foreground">{voiceDuration}</p>
                        </div>
                        <button
                          type="button"
                          onClick={handleDeleteVoiceNote}
                          className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 py-3 rounded-xl border border-border bg-secondary text-foreground font-medium hover:bg-muted transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 rounded-xl primary-gradient text-primary-foreground font-semibold hover:opacity-90 transition-all shadow-md"
                  >
                    Create Task
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}