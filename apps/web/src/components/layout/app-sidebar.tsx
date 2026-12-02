import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, CheckSquare, LayoutGrid, Plus, Users } from "lucide-react";

import type { User } from "@/api/types/users";
import { useAuth } from "@/context/auth-provider";
import { useUpdateAvatar } from "@/services/account.service";
import { useUnreadNotificationCount } from "@/services/notifications.service";
import { useProjects } from "@/services/projects.service";
import { AccountMenu } from "./account-menu";

const itemClass = (active: boolean) =>
  `flex h-8 w-full items-center gap-2 rounded-md px-2 text-compact transition duration-150 ${
    active
      ? "bg-background font-medium text-foreground ring-1 ring-border/60 shadow-card"
      : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
  }`;

export function AppSidebar({
  user,
  onCreateProject,
  onNavigate,
}: {
  user: User;
  onCreateProject: () => void;
  onNavigate?: () => void;
}) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const projectsQuery = useProjects();
  const unreadQuery = useUnreadNotificationCount(user.id);
  const avatarMutation = useUpdateAvatar();
  const projects = projectsQuery.data ?? [];

  return (
    <>
      <div className="flex h-12 shrink-0 items-center gap-2 px-2 pt-1">
        <span className="flex size-6 items-center justify-center rounded-md bg-primary text-meta font-bold text-primary-foreground">
          OP
        </span>
        <span className="text-compact font-semibold tracking-tightest">
          Open Project
        </span>
      </div>

      <nav
        aria-label="Điều hướng chính"
        className="flex flex-col gap-0.5 px-1.5"
      >
        <button
          type="button"
          onClick={() => {
            void navigate({ to: "/" });
            onNavigate?.();
          }}
          aria-current={pathname === "/" ? "page" : undefined}
          className={itemClass(pathname === "/")}
        >
          <LayoutGrid className="size-4 shrink-0" aria-hidden="true" />
          Tổng quan
        </button>
        <button
          type="button"
          onClick={() => {
            void navigate({ to: "/my-tasks" });
            onNavigate?.();
          }}
          aria-current={pathname === "/my-tasks" ? "page" : undefined}
          className={itemClass(pathname === "/my-tasks")}
        >
          <CheckSquare className="size-4 shrink-0" aria-hidden="true" />
          Việc của tôi
        </button>
        <button
          type="button"
          onClick={() => {
            void navigate({ to: "/inbox" });
            onNavigate?.();
          }}
          aria-current={pathname === "/inbox" ? "page" : undefined}
          className={itemClass(pathname === "/inbox")}
        >
          <Bell className="size-4 shrink-0" aria-hidden="true" />
          Hộp thư
          {unreadQuery.data && unreadQuery.data.count > 0 ? (
            <span className="ml-auto text-meta tabular-nums text-muted-foreground">
              {unreadQuery.data.count}
            </span>
          ) : null}
          {unreadQuery.error ? (
            <span className="sr-only">
              Không thể tải số thông báo chưa đọc.
            </span>
          ) : null}
        </button>
      </nav>

      <div className="mt-4 flex items-center justify-between px-2.5 pb-1">
        <p className="text-meta font-medium tracking-caps text-muted-foreground/80 uppercase">
          Dự án
        </p>
        <button
          type="button"
          onClick={onCreateProject}
          aria-label="Tạo dự án"
          className="flex size-5 items-center justify-center rounded text-muted-foreground/70 transition-colors duration-150 hover:bg-background hover:text-foreground"
        >
          <Plus className="size-3.5" aria-hidden="true" />
        </button>
      </div>

      <nav
        aria-label="Dự án"
        className="flex min-h-0 flex-col gap-0.5 overflow-y-auto p-1.5"
      >
        {projects.map((project) => {
          const active = pathname === `/projects/${project.id}`;
          return (
            <button
              key={project.id}
              type="button"
              onClick={() => {
                void navigate({
                  to: "/projects/$projectId",
                  params: { projectId: project.id },
                });
                onNavigate?.();
              }}
              aria-current={active ? "page" : undefined}
              className={itemClass(active)}
            >
              <span className="truncate">{project.name}</span>
              <span className="ml-auto font-mono text-meta text-muted-foreground/80">
                {project.project_key}
              </span>
            </button>
          );
        })}
        {projectsQuery.isPending ? (
          <p className="px-2 py-1 text-meta text-muted-foreground">
            Đang tải dự án...
          </p>
        ) : null}
        {projectsQuery.error ? (
          <p role="alert" className="px-2 py-1 text-meta text-destructive">
            Không thể tải danh sách dự án.
          </p>
        ) : null}
        {!projectsQuery.isPending &&
        !projectsQuery.error &&
        !projects.length ? (
          <p className="px-2 py-1 text-meta text-muted-foreground">
            Chưa có dự án.
          </p>
        ) : null}
      </nav>

      {user.role === "admin" ? (
        <nav
          aria-label="Quản trị"
          className="mt-3 flex flex-col gap-0.5 px-1.5"
        >
          <p className="px-1 pb-1 text-meta font-medium tracking-caps text-muted-foreground/80 uppercase">
            Quản trị
          </p>
          <button
            type="button"
            onClick={() => {
              void navigate({ to: "/admin/users" });
              onNavigate?.();
            }}
            aria-current={pathname === "/admin/users" ? "page" : undefined}
            className={itemClass(pathname === "/admin/users")}
          >
            <Users className="size-4 shrink-0" aria-hidden="true" />
            Quản lý tài khoản
          </button>
        </nav>
      ) : null}

      <div className="mt-auto p-1.5">
        <AccountMenu
          user={user}
          logout={logout}
          onAccountClick={() => {
            void navigate({ to: "/settings" });
            onNavigate?.();
          }}
          onInboxClick={() => {
            void navigate({ to: "/inbox" });
            onNavigate?.();
          }}
          onAvatarUpload={(file) => avatarMutation.mutate(file)}
          avatarUploading={avatarMutation.isPending}
        />
      </div>
    </>
  );
}
