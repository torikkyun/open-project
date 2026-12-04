export type AuditFilters = {
  action?: string
  limit?: number
}

export function auditPath(filters: AuditFilters = {}) {
  const params = new URLSearchParams()
  if (filters.action) params.set("action", filters.action)
  params.set("limit", String(filters.limit ?? 100))
  return `/admin/audit?${params.toString()}`
}
