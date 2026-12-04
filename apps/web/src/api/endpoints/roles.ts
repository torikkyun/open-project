import { api } from "@/api/client"
import type { Role, RoleInput, RoleUpdate } from "@/api/types"

export const rolesPath = "/admin/roles"

export function createRole(body: RoleInput) {
  return api<Role>(rolesPath, {
    method: "POST",
    body: JSON.stringify(body),
  })
}

export function updateRole(id: string, body: RoleUpdate) {
  return api<Role>(`${rolesPath}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  })
}

export function deleteRole(id: string) {
  return api<void>(`${rolesPath}/${id}`, { method: "DELETE" })
}
