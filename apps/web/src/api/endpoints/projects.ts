export const projectStatsPath = "/admin/projects/stats"

export function projectsPath(q = "") {
  const params = new URLSearchParams()
  if (q) params.set("q", q)
  const query = params.toString()
  return query ? `/admin/projects?${query}` : "/admin/projects"
}
