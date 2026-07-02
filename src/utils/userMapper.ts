import type { User, UserRole } from "@/types";
import type { BackendUser } from "@/api/users";

/**
 * Maps a backend user object (single `name` field) to the frontend User type
 * (firstName + lastName split).
 */
export function mapBackendUserToFrontend(bu: BackendUser): User {
  const nameParts = [`${bu.firstName || ""}`, `${bu.lastName || ""}`];
  const firstName = nameParts[0] || "";
  const lastName = nameParts.slice(1).join(" ") || "";

  return {
    userId: bu.userId,
    firstName,
    lastName,
    email: bu.email,
    role: (bu.role as UserRole) || "Employee",
    isActive: bu.isActive ?? true,
    title: bu.title,
    departmentId: bu.departmentId || undefined,
    department: bu.department,
    createdAt: bu.createdAt || new Date().toISOString(),
    updatedAt: bu.updatedAt || new Date().toISOString(),
  };
}

/**
 * Maps frontend User fields to backend-compatible payload.
 */
export function mapFrontendToBackendPayload(data: {
  firstName?: string;
  lastName?: string;
  email?: string;
  role?: string;
  title?: string;
  departmentId?: string;
  isActive?: boolean;
}): Record<string, {
  firstName?: string;
  lastName?: string;
  email?: string;
  role?: string;
  title?: string;
  departmentId?: string;
  isActive?: boolean;
}> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const payload: Record<string, any> = {};
  console.log("user creation payload.....",payload)

  if (data.firstName !== undefined ) payload.firstName = data.firstName
  if (data.lastName !== undefined) payload.lastName = data.lastName;
  if (data.email !== undefined) payload.email = data.email;
  if (data.role !== undefined) payload.role = data.role;
  if (data.title !== undefined) payload.title = data.title;
  if (data.departmentId !== undefined) payload.departmentId = data.departmentId;
  if (data.isActive !== undefined) payload.isActive = data.isActive;

  return payload;
}
