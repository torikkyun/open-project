import { useState } from "react"

import { rolesPath } from "@/api/endpoints/roles"
import { projectsPath } from "@/api/endpoints/projects"
import { removeUserProject, setUserProject, userProjectsPath } from "@/api/endpoints/users"
import type { ProjectRow, Role, UserProject } from "@/api/types"
import { useApi } from "@/hooks/use-api"

export function useUserMemberships(userId: string | null, onChanged: () => void) {
  const memberships = useApi<UserProject[]>(userId ? userProjectsPath(userId) : null)
  const roles = useApi<Role[]>(userId ? rolesPath : null)
  const projects = useApi<ProjectRow[]>(userId ? projectsPath() : null)
  const [error, setError] = useState<string | null>(null)

  async function assign(projectId: string, roleTemplateId: string) {
    if (!userId) return
    setError(null)
    try {
      await setUserProject(userId, projectId, roleTemplateId)
      memberships.reload()
      onChanged()
    } catch (caught) {
      setError((caught as Error).message)
    }
  }

  async function remove(projectId: string) {
    if (!userId) return
    setError(null)
    try {
      await removeUserProject(userId, projectId)
      memberships.reload()
      onChanged()
    } catch (caught) {
      setError((caught as Error).message)
    }
  }

  return { memberships, roles, projects, error, assign, remove }
}
