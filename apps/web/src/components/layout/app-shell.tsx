import { Outlet } from "@tanstack/react-router";
import { useState, type CSSProperties } from "react";

import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useAuth } from "@/context/auth-provider";
import { AppSidebar } from "./app-sidebar";
import { CreateProjectDialog } from "./create-project-dialog";

export function AppShell() {
  const { user } = useAuth();
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  if (!user) return null;

  return (
    <SidebarProvider
      style={{ "--sidebar-width": "15rem" } as CSSProperties}
      className="h-svh overflow-hidden"
    >
      <AppSidebar
        user={user}
        onCreateProject={() => setCreateProjectOpen(true)}
      />
      <SidebarInset className="h-svh overflow-hidden">
        <SidebarTrigger className="fixed top-3 left-3 z-40 rounded-full border bg-background shadow-md md:hidden" />
        <Outlet />
      </SidebarInset>
      <CreateProjectDialog
        open={createProjectOpen}
        onOpenChange={setCreateProjectOpen}
      />
    </SidebarProvider>
  );
}
