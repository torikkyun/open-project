import { useState } from "react"

import { auditPath } from "@/api/endpoints/audit"
import type { AuditRow } from "@/api/types"
import { useApi } from "@/hooks/use-api"
import { useDebounced } from "@/hooks/use-debounced"

export function useAuditLog() {
  const [action, setAction] = useState("")
  const debounced = useDebounced(action)
  const logs = useApi<AuditRow[]>(auditPath({ action: debounced || undefined, limit: 100 }))

  return { action, setAction, logs }
}
