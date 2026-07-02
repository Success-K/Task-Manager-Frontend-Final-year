import apiClient from "./axios";

export interface LoginResponse {
  message: string;
  token: string;
  user: {
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    departmentId?: string;
    department?: { departmentId: string; name: string };
  };
}

export interface RegisterResponse {
  message: string;
  token: string;
  user: {
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    departmentId?: string;
    department?: { departmentId: string; name: string };
  };
}

export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post<LoginResponse>("/auth/login", { email, password }),
  register: (data: { firstName: string; lastName: string;string; email: string; password: string; role?: string; title?: string; departmentId?: string }) =>
    apiClient.post<RegisterResponse>("/auth/register", data),
};
