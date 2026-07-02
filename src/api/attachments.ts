import apiClient from "./axios";

export const attachmentsApi = {
  create: (taskId: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("taskId", taskId);
    // formData.append("name", file.name);
    // formData.append("fileSize", String(file.size));
    // formData.append("fileType", file.type);
    return apiClient.post(
      "/attachments",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
  },
  delete: (attachmentId: string) =>
    apiClient.delete<{ message: string }>(`/attachments/${attachmentId}`),
  download: (attachmentId: string) =>
    apiClient.get<Blob>(`/attachments/${attachmentId}/download`, {
      responseType: "blob",
    }),
};
