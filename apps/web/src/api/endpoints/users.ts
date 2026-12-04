import { api } from "@/api/client"
import type { AppRole, UserProject, UserRow, UserUpdate } from "@/api/types"

export type UserFilters = {
  q?: string
  app_role?: AppRole | "all"
  active?: boolean
}

export function usersPath(filters: UserFilters = {}) {
  const params = new URLSearchParams()
  if (filters.q) params.set("q", filters.q)
  if (filters.app_role && filters.app_role !== "all") params.set("app_role", filters.app_role)
  if (filters.active !== undefined) params.set("active", String(filters.active))
  const query = params.toString()
  return query ? `/admin/users?${query}` : "/admin/users"
}

export function updateUser(id: string, body: UserUpdate) {
  return api<UserRow>(`/admin/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  })
}

export function userProjectsPath(userId: string) {
  return `/admin/users/${userId}/projects`
}

export function setUserProject(userId: string, projectId: string, roleTemplateId: string) {
  return api<UserProject>(`/admin/users/${userId}/projects/${projectId}`, {
    method: "PUT",
    body: JSON.stringify({ role_template_id: roleTemplateId }),
  })
}

export function removeUserProject(userId: string, projectId: string) {
  return api<void>(`/admin/users/${userId}/projects/${projectId}`, { method: "DELETE" })
}
