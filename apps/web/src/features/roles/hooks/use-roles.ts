import { useState } from "react"

import { createRole, deleteRole, rolesPath, updateRole } from "@/api/endpoints/roles"
import type { Role } from "@/api/types"
import { useApi } from "@/hooks/use-api"

export type RoleDraft = {
  id?: string
  key: string
  name: string
  description: string
  permissions: string
}

export function useRoles() {
  const roles = useApi<Role[]>(rolesPath)
  const [error, setError] = useState<string | null>(null)

  async function save(draft: RoleDraft) {
    setError(null)
    const body = {
      name: draft.name,
      description: draft.description,
      permissions: draft.permissions
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    }
    try {
      if (draft.id) {
        await updateRole(draft.id, body)
      } else {
        await createRole({ ...body, key: draft.key })
      }
      roles.reload()
      return true
    } catch (caught) {
      setError((caught as Error).message)
      return false
    }
  }

  async function remove(role: Role) {
    setError(null)
    try {
      await deleteRole(role.id)
      roles.reload()
    } catch (caught) {
      setError((caught as Error).message)
    }
  }

  return { roles, error, save, remove }
}
