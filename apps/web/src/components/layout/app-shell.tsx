import { useState } from "react";
import { Outlet } from "@tanstack/react-router";

import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { useAuth } from "@/context/auth-provider";
import { AppCommandBar } from "./app-command-bar";
import { AppSidebar } from "./app-sidebar";
import { CreateProjectDialog } from "./create-project-dialog";

export function AppShell() {
  const { user } = useAuth();
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  if (!user) return null;

  return (
    <div className="flex h-dvh gap-2 overflow-hidden bg-muted/50 p-2 pt-safe pb-safe">
      <aside className="hidden w-60 shrink-0 flex-col lg:flex">
        <AppSidebar
          user={user}
          onCreateProject={() => setCreateProjectOpen(true)}
        />
      </aside>

      <Sheet open={navOpen} onOpenChange={setNavOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-64 gap-0 bg-background p-0"
        >
          <SheetTitle className="sr-only">Điều hướng</SheetTitle>
          <AppSidebar
            user={user}
            onCreateProject={() => {
              setNavOpen(false);
              setCreateProjectOpen(true);
            }}
            onNavigate={() => setNavOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 overflow-hidden rounded-xl bg-background ring-1 ring-border/60 shadow-surface">
        <div className="flex min-w-0 flex-1 flex-col">
          <AppCommandBar
            user={user}
            onOpenNav={() => setNavOpen(true)}
            onCreateProject={() => setCreateProjectOpen(true)}
          />
          <div className="min-h-0 flex-1 overflow-hidden">
            <Outlet />
          </div>
        </div>
      </div>

      <CreateProjectDialog
        open={createProjectOpen}
        onOpenChange={setCreateProjectOpen}
      />
    </div>
  );
}
