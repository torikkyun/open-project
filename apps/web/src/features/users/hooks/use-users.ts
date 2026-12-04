import { useState } from "react"

import { updateUser, usersPath } from "@/api/endpoints/users"
import type { AppRole, UserRow, UserUpdate } from "@/api/types"
import { useApi } from "@/hooks/use-api"
import { useDebounced } from "@/hooks/use-debounced"

export type ActiveFilter = "all" | "active" | "locked"

export function useUsers() {
  const [query, setQuery] = useState("")
  const [roleFilter, setRoleFilter] = useState<AppRole | "all">("all")
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("all")
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const debounced = useDebounced(query)

  const users = useApi<UserRow[]>(
    usersPath({
      q: debounced || undefined,
      app_role: roleFilter,
      active: activeFilter === "all" ? undefined : activeFilter === "active",
    })
  )

  async function patch(user: UserRow, body: UserUpdate) {
    setPendingId(user.id)
    setError(null)
    try {
      await updateUser(user.id, body)
      users.reload()
    } catch (caught) {
      setError((caught as Error).message)
    } finally {
      setPendingId(null)
    }
  }

  return {
    users,
    query,
    setQuery,
    roleFilter,
    setRoleFilter,
    activeFilter,
    setActiveFilter,
    pendingId,
    error,
    patch,
  }
}
