import { User } from "@/types";
import apiClient from "./axios";

export interface Department {
  departmentId: string;
  name:string
  createdAt?: string;
  updatedAt?: string;
  Users?: User[];
}

export const departmentsApi = {
    getAll: () =>
      apiClient.get<{ message: string; departments: Department[] }>("/departments"),
    getById: (departmentId: string) =>
      apiClient.get<{ message: string; task: Department }>(`/departments/${departmentId}`),
    create: (data:  {name:string}) =>
      apiClient.post<{ message: string; department: Department }>("/departments", data),
    update: (departmentId: string, data: Record<string, Department>) =>
      apiClient.put<{ message: string; department: Department }>(`/departments/${departmentId}`, data),
    delete: (departmentId: string) =>
      apiClient.delete<{ message: string }>(`/departments/${departmentId}`),
  };