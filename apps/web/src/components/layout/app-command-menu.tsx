import { useNavigate } from "@tanstack/react-router";
import { Command } from "cmdk";
import {
  Bell,
  CheckSquare,
  LayoutGrid,
  Plus,
  Search,
  Settings,
  Users,
} from "lucide-react";

import type { User } from "@/api/types/users";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useProjects } from "@/services/projects.service";

const GROUP =
  "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-meta [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:tracking-caps [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group-heading]]:uppercase";

const ITEM =
  "flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-compact text-foreground outline-none data-[selected=true]:bg-muted data-[selected=true]:ring-1 data-[selected=true]:ring-border/60";

export function AppCommandMenu({
  user,
  open,
  onOpenChange,
  onCreateProject,
}: {
  user: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreateProject: () => void;
}) {
  const navigate = useNavigate();
  const projectsQuery = useProjects();
  const projects = projectsQuery.data ?? [];

  function run(action: () => void) {
    onOpenChange(false);
    action();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="gap-0 overflow-hidden p-0 sm:max-w-lg"
      >
        <DialogTitle className="sr-only">Tìm kiếm và điều hướng</DialogTitle>
        <Command label="Tìm kiếm và điều hướng" loop>
          <div className="flex items-center gap-2 border-b border-border/60 px-3">
            <Search
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <Command.Input
              placeholder="Tìm trang hoặc dự án..."
              className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <kbd className="hidden rounded border border-border/70 bg-background px-1 py-0.5 font-sans text-meta text-muted-foreground sm:block">
              Esc
            </kbd>
          </div>

          <Command.List className="max-h-104 overflow-y-auto p-1.5">
            <Command.Empty className="px-3 py-6 text-center text-compact text-muted-foreground">
              Không tìm thấy kết quả.
            </Command.Empty>

            <Command.Group heading="Điều hướng" className={GROUP}>
              <Command.Item
                value="Tổng quan"
                className={ITEM}
                onSelect={() => run(() => void navigate({ to: "/" }))}
              >
                <LayoutGrid className="size-4 text-muted-foreground" aria-hidden="true" />
                Tổng quan
              </Command.Item>
              <Command.Item
                value="Việc của tôi"
                className={ITEM}
                onSelect={() => run(() => void navigate({ to: "/my-tasks" }))}
              >
                <CheckSquare className="size-4 text-muted-foreground" aria-hidden="true" />
                Việc của tôi
              </Command.Item>
              <Command.Item
                value="Hộp thư thông báo"
                className={ITEM}
                onSelect={() => run(() => void navigate({ to: "/inbox" }))}
              >
                <Bell className="size-4 text-muted-foreground" aria-hidden="true" />
                Hộp thư
              </Command.Item>
              <Command.Item
                value="Cài đặt tài khoản"
                className={ITEM}
                onSelect={() => run(() => void navigate({ to: "/settings" }))}
              >
                <Settings className="size-4 text-muted-foreground" aria-hidden="true" />
                Cài đặt
              </Command.Item>
              {user.role === "admin" ? (
                <Command.Item
                  value="Quản lý tài khoản quản trị"
                  className={ITEM}
                  onSelect={() => run(() => void navigate({ to: "/admin/users" }))}
                >
                  <Users className="size-4 text-muted-foreground" aria-hidden="true" />
                  Quản lý tài khoản
                </Command.Item>
              ) : null}
            </Command.Group>

            {projects.length ? (
              <Command.Group heading="Dự án" className={GROUP}>
                {projects.map((project) => (
                  <Command.Item
                    key={project.id}
                    value={`${project.name} ${project.project_key}`}
                    className={ITEM}
                    onSelect={() =>
                      run(() =>
                        void navigate({
                          to: "/projects/$projectId",
                          params: { projectId: project.id },
                        }),
                      )
                    }
                  >
                    <span className="min-w-0 flex-1 truncate">
                      {project.name}
                    </span>
                    <span className="font-mono text-meta text-muted-foreground">
                      {project.project_key}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            ) : null}

            <Command.Group heading="Hành động" className={GROUP}>
              <Command.Item
                value="Tạo dự án mới"
                className={ITEM}
                onSelect={() => run(onCreateProject)}
              >
                <Plus className="size-4 text-muted-foreground" aria-hidden="true" />
                Tạo dự án mới
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
