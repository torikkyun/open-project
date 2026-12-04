import { useEffect } from "react"
import { Outlet, useNavigate } from "@tanstack/react-router"

import { Skeleton } from "@/components/ui/skeleton"
import { useMe } from "@/hooks/use-me"

export function GodLayout() {
  const { me, loading } = useMe()
  const navigate = useNavigate()

  useEffect(() => {
    if (!loading && me && me.app_role !== "superadmin") navigate({ to: "/" })
  }, [loading, me, navigate])

  if (loading || !me) return <Skeleton className="h-8 w-40" />

  return <Outlet />
}
