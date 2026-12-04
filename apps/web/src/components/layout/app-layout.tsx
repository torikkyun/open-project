import { useEffect } from "react"
import { Outlet, useLocation, useNavigate } from "@tanstack/react-router"

import { AppSidebar } from "@/components/layout/app-sidebar"
import { Separator } from "@/components/ui/separator"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { useMe } from "@/hooks/use-me"

export function AppLayout() {
  const { me, loading } = useMe()
  const navigate = useNavigate()
  const pathname = useLocation({ select: (location) => location.pathname })
  const godMode = pathname.startsWith("/god")

  useEffect(() => {
    if (!loading && !me) navigate({ to: "/login" })
  }, [loading, me, navigate])

  if (loading || !me) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <Skeleton className="h-8 w-40" />
      </div>
    )
  }

  return (
    <SidebarProvider>
      <AppSidebar me={me} godMode={godMode} />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4 group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <SidebarTrigger />
          <Separator orientation="vertical" className="mr-2 data-vertical:h-4 data-vertical:self-auto" />
          <h1 className="text-base font-medium">{godMode ? "God mode" : "Dashboard"}</h1>
        </header>
        <div className="flex flex-1 flex-col p-6">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
