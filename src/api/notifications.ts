/* eslint-disable @typescript-eslint/no-explicit-any */
import apiClient from "./axios";


// import type { Notification } from "@/types";
//
// export const notificationsApi = {
//   getAll: () => apiClient.get<Notification[]>("/notifications"),
//   markRead: (id: string) => apiClient.patch(`/notifications/${id}/read`),
//   markAllRead: () => apiClient.patch("/notifications/read-all"),
// };


export const notificationsApi = {
  getAll: () =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    apiClient.get<{ message: string; notifications: any[] }>("/notifications"),
  getMyNotifications: () =>
    apiClient.get<{ message: string; notifications: any[] }>("/notifications/my-notifications"),
  getById: (notificationId: string) =>
    apiClient.get<{ message: string; notification: any }>(`/notifications/${notificationId}`),
  create: (data: {
    type: string;
    message: string;
    recipientId: string[];
    senderId?: string;
    taskId?: string;
    departmentId?: string;
  }) =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    apiClient.post<{ message: string; notifications?: any[]; notification?: any }>(
      "/notifications",
      data
    ),
  update: (notificationId: string, data: Record<string, any>) =>
    apiClient.put<{ message: string; notification: any }>(`/notifications/${notificationId}`, data),
  delete: (notificationId: string) =>
    apiClient.delete<{ message: string }>(`/notifications/${notificationId}`),
};
