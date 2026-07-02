/* eslint-disable @typescript-eslint/no-explicit-any */
import { Reaction, TaskActivity } from "@/types";
import apiClient from "./axios";

/* --- commented out old mock-based API ---
// import type { Task, TaskPriority, TaskStatus } from "@/types";
//
// export const tasksApi = {
//   getAll: () => apiClient.get<Task[]>("/tasks"),
//   getById: (id: string) => apiClient.get<Task>(`/tasks/${id}`),
//   create: (data: Partial<Task>) => apiClient.post<Task>("/tasks", data),
//   update: (id: string, data: Partial<Task>) => apiClient.patch<Task>(`/tasks/${id}`, data),
//   delete: (id: string) => apiClient.delete(`/tasks/${id}`),
//   updateStatus: (id: string, status: TaskStatus) =>
//     apiClient.patch<Task>(`/tasks/${id}/status`, { status }),
//   updatePriority: (id: string, priority: TaskPriority) =>
//     apiClient.patch<Task>(`/tasks/${id}/priority`, { priority }),
//   addComment: (taskId: string, content: string) =>
//     apiClient.post(`/tasks/${taskId}/comments`, { content }),
//   addAttachment: (taskId: string, file: File) => {
//     const formData = new FormData();
//     formData.append("file", file);
//     return apiClient.post(`/tasks/${taskId}/attachments`, formData, {
//       headers: { "Content-Type": "multipart/form-data" },
//     });
//   },
// };
*/

export interface Task {
  taskId: string;
  departmentId: string;
  columnId: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  dueDate?: string;
  hasVoiceNote: boolean;
  voiceNoteUrl?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  // Relations (populated)
  assignees?: {userId:string, firstName:string, lastName:string, role:string, email:string }[];
  comments?: {commentId:string, content:string, createdAt:string}[];
  attachments?: {attachmentId:string, name:string, url:string}[];
  reactions?: Reaction[];
  // activities?: TaskActivity[];
}

export const tasksApi = {
  getAll: () =>
    apiClient.get<{ message: string; tasks: Task[] }>("/tasks"),
  getById: (taskId: string) =>
    apiClient.get<{ message: string; task: Task }>(`/tasks/${taskId}`),
  create: (data: {
    departmentId?: string;
    columnId: string;
    title: string;
    description: string;
    priority: string;
    status: string;
    dueDate?: string;
    hasVoiceNote?: boolean;
    voiceNoteUrl?: string;
    voiceNoteFile?: File;
    assignees?: {userId:string, firstName:string, lastName:string, role:string, email:string }[];
    comments?: {commentId:string, content:string, userId:string, createdAt:string}[];
    attachments?: {attachmentId:string, name:string, url:string}[];
    reactions?: Reaction[];
  }) => {
    // If a voice note Blob/File is provided, send the whole task as multipart/form-data
    console.log("creating task************************")
    if (data.voiceNoteFile) {
      const fd = new FormData();
      const fileName =
        (data.voiceNoteFile as File).name ||
        `voice-note-${Date.now()}.webm`;
      fd.append("voiceNote", data.voiceNoteFile, fileName);


      // Append scalar fields
      const scalarKeys: (keyof typeof data)[] = [
        "departmentId", "columnId", "title", "description",
        "priority", "status", "dueDate", "hasVoiceNote", "voiceNoteUrl",
      ];
      scalarKeys.forEach(k => {
        const v = data[k];
        if (v !== undefined && v !== null) fd.append(k as string, String(v));
      });

      // Assignees as JSON (array of userIds is what the backend expects elsewhere)
      if (data.assignees && data.assignees.length) {
        fd.append(
          "assignees",
          JSON.stringify(data.assignees.map(a => a.userId))
        );
      }
      console.log("****************sending a voicenote on task")

      return apiClient.post<{ message: string; task: Task }>(
        "/tasks",
        fd,
        {
          headers: {
            // Explicitly forcing multipart to overwrite any global JSON defaults
            "Content-Type": "multipart/form-data",
          },
          // CRITICAL: Tells Axios not to automatically stringify the FormData object into a JSON string
          transformRequest: (data) => data,
        }
      );
    }else{
      return apiClient.post<{ message: string; task: Task }>("/tasks", data);
    }


    
  },
  update: (taskId: string, data: Record<string, any>) => {
    // If a voice note Blob/File is provided, send the whole update as multipart/form-data
    if (data.voiceNoteFile) {
      const fd = new FormData();
      const fileName =
        (data.voiceNoteFile as File).name ||
        `voice-note-${Date.now()}.webm`;
      fd.append("voiceNote", data.voiceNoteFile, fileName);

      Object.entries(data).forEach(([key, value]) => {
        if (key === "voiceNoteFile" || value === undefined || value === null) return;
        if (Array.isArray(value) || typeof value === "object") {
          fd.append(key, JSON.stringify(value));
        } else {
          fd.append(key, String(value));
        }
      });

      return apiClient.put<{ message: string; task: Task }>(
        `/tasks/${taskId}`,
        fd,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
    }

    return apiClient.put<{ message: string; task: Task }>(`/tasks/${taskId}`, data);
  },
  delete: (taskId: string) =>
    apiClient.delete<{ message: string }>(`/tasks/${taskId}`),
};
