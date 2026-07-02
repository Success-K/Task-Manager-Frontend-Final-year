import apiClient from "./axios";

// Backend user shape (name is a single field, departmentId instead of departmentId)
export interface BackendUser {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  title?: string;
  departmentId?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  department?: { departmentId: string; name: string };
}

/* --- commented out old mock-based API ---
// import apiClient from "./axios";
// import type { User } from "@/types";
//
// export const usersApi = {
//   getAll: () => apiClient.get<User[]>("/users"),
//   getById: (id: string) => apiClient.get<User>(`/users/${id}`),
//   create: (data: Partial<User>) => apiClient.post<User>("/users", data),
//   update: (id: string, data: Partial<User>) => apiClient.patch<User>(`/users/${id}`, data),
//   delete: (id: string) => apiClient.delete(`/users/${id}`),
// };
*/

export const usersApi = {
  getAll: () =>
    apiClient.get<{ message: string; users: BackendUser[] }>("/users"),
  getById: (userId: string) =>
    apiClient.get<{ message: string; user: BackendUser }>(`/users/${userId}`),
  create: (data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role?: string;
    title?: string;
    departmentId?: string;
  }) =>
    apiClient.post<{ message: string; user: BackendUser }>("/users", data),
  update: (userId: string, data: Partial<{
    firstName: string;
    lastName:string;
    email: string;
    password: string;
    role: string;
    title: string;
    departmentId: string;
    isActive: boolean;
  }>) =>
    apiClient.put<{ message: string; user: BackendUser }>(`/users/${userId}`, data),
  delete: (userId: string) =>
    apiClient.delete<{ message: string }>(`/users/${userId}`),
};
