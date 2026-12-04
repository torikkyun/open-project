import { useState } from "react"

import { projectsPath, projectStatsPath } from "@/api/endpoints/projects"
import type { ProjectRow, ProjectStats } from "@/api/types"
import { useApi } from "@/hooks/use-api"
import { useDebounced } from "@/hooks/use-debounced"

export function useProjects() {
  const [query, setQuery] = useState("")
  const debounced = useDebounced(query)
  const stats = useApi<ProjectStats>(projectStatsPath)
  const projects = useApi<ProjectRow[]>(projectsPath(debounced))

  return { query, setQuery, stats, projects }
}
