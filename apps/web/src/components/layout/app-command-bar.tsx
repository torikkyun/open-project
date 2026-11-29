import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Bell, Menu, Plus, Search } from "lucide-react";

import type { User } from "@/api/types/users";
import { useUnreadNotificationCount } from "@/services/notifications.service";
import { AppCommandMenu } from "./app-command-menu";

export function AppCommandBar({
  user,
  onOpenNav,
  onCreateProject,
}: {
  user: User;
  onOpenNav: () => void;
  onCreateProject: () => void;
}) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const unreadQuery = useUnreadNotificationCount(user.id);
  const unread = unreadQuery.data?.count ?? 0;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setMenuOpen((open) => !open);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-border/60 px-2.5">
        <button
          type="button"
          onClick={onOpenNav}
          aria-label="Mở điều hướng"
          className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground lg:hidden"
        >
          <Menu className="size-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="flex h-8 w-40 min-w-0 items-center gap-2 rounded-lg bg-muted/60 px-2.5 text-left text-compact text-muted-foreground transition-colors duration-150 hover:bg-muted sm:w-72"
        >
          <Search className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">Tìm trang hoặc dự án</span>
          <kbd className="ml-auto hidden shrink-0 rounded border border-border/70 bg-background px-1 py-0.5 font-sans text-meta sm:block">
            ⌘K
          </kbd>
        </button>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void navigate({ to: "/inbox" })}
            aria-label={
              unread > 0 ? `Hộp thư, ${unread} thông báo chưa đọc` : "Hộp thư"
            }
            className="relative flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
          >
            <Bell className="size-4" aria-hidden="true" />
            {unread > 0 ? (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-primary ring-2 ring-background"
              />
            ) : null}
          </button>
          <button
            type="button"
            onClick={onCreateProject}
            className="flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-compact font-medium text-primary-foreground transition duration-150 ease-out hover:bg-primary/90 active:scale-95 motion-reduce:transition-none"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Dự án mới
          </button>
        </div>
      </div>

      <AppCommandMenu
        user={user}
        open={menuOpen}
        onOpenChange={setMenuOpen}
        onCreateProject={onCreateProject}
      />
    </>
  );
}
