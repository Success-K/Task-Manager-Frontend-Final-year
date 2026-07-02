import apiClient from "./axios";

export const commentsApi = {
  create: (data: { content: string; taskId: string }) =>
    apiClient.post<{ message: string; comment: any }>("/comments", data),
  getComments: ()=>
    apiClient.get(`/comments`),
  delete: (commentId: string) =>
    apiClient.delete<{ message: string }>(`/comments/${commentId}`),
  update: (commentId: string, data: { content: string }) =>
    apiClient.put<{ message: string; comment: any }>(`/comments/${commentId}`, data),
};
