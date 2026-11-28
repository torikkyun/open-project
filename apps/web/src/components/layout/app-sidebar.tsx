import { useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  CheckSquare,
  FolderKanban,
  Plus,
  Users,
} from "lucide-react";

import type { User } from "@/api/types/users";
import { Badge } from "@/components/ui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useAuth } from "@/context/auth-provider";
import { useUpdateAvatar } from "@/services/account.service";
import { useUnreadNotificationCount } from "@/services/notifications.service";
import { useProjects } from "@/services/projects.service";
import { AccountMenu } from "./account-menu";

export function AppSidebar({
  user,
  onCreateProject,
}: {
  user: User;
  onCreateProject: () => void;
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
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-12 shrink-0 justify-center px-2">
        <div className="flex h-full items-center gap-2 px-1 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
            OP
          </div>
          <span className="truncate font-semibold group-data-[collapsible=icon]:hidden">
            Open Project
          </span>
        </div>
      </SidebarHeader>
      <SidebarContent className="gap-1 py-1">
        <SidebarGroup className="py-1">
          <SidebarGroupLabel>Không gian làm việc</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={pathname === "/"}
                  tooltip="Tổng quan"
                  onClick={() => void navigate({ to: "/" })}
                >
                  <FolderKanban />
                  Tổng quan
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={pathname === "/my-tasks"}
                  tooltip="Việc của tôi"
                  onClick={() => void navigate({ to: "/my-tasks" })}
                >
                  <CheckSquare />
                  Việc của tôi
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={pathname === "/inbox"}
                  tooltip="Hộp thư"
                  onClick={() => void navigate({ to: "/inbox" })}
                >
                  <Bell />
                  Hộp thư
                  {unreadQuery.data && unreadQuery.data.count > 0 && (
                    <Badge variant="secondary" className="ml-auto">
                      {unreadQuery.data.count}
                    </Badge>
                  )}
                  {unreadQuery.error && (
                    <span className="sr-only">
                      Không thể tải số thông báo chưa đọc.
                    </span>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {user.role === "admin" && (
          <SidebarGroup className="py-1">
            <SidebarGroupLabel>Quản trị</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip="Quản lý tài khoản"
                    isActive={pathname === "/admin/users"}
                    onClick={() => void navigate({ to: "/admin/users" })}
                  >
                    <Users />
                    Quản lý tài khoản
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
        <SidebarGroup className="min-h-0 flex-1 py-1">
          <SidebarGroupLabel>Dự án</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Tạo dự án" onClick={onCreateProject}>
                  <Plus />
                  Tạo dự án
                </SidebarMenuButton>
              </SidebarMenuItem>
              {projects.map((project) => {
                const active = pathname === `/projects/${project.id}`;
                return (
                  <SidebarMenuItem key={project.id}>
                    <SidebarMenuButton
                      tooltip={project.name}
                      isActive={active}
                      onClick={() =>
                        void navigate({
                          to: "/projects/$projectId",
                          params: { projectId: project.id },
                        })
                      }
                      className="h-7 gap-2 pr-1.5"
                    >
                      <FolderKanban className="size-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{project.name}</span>
                      <Badge
                        variant={active ? "default" : "outline"}
                        className="ml-auto shrink-0 font-mono group-data-[collapsible=icon]:hidden"
                      >
                        {project.project_key}
                      </Badge>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
              {projectsQuery.isPending && (
                <p className="px-2 py-1 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
                  Đang tải dự án...
                </p>
              )}
              {projectsQuery.error && (
                <p
                  role="alert"
                  className="px-2 py-1 text-xs text-destructive group-data-[collapsible=icon]:hidden"
                >
                  Không thể tải danh sách dự án.
                </p>
              )}
              {!projectsQuery.isPending &&
                !projectsQuery.error &&
                !projects.length && (
                  <p className="px-2 py-1 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
                    Chưa có dự án.
                  </p>
                )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t p-2 group-data-[collapsible=icon]:items-center">
        <AccountMenu
          user={user}
          logout={logout}
          onAccountClick={() => void navigate({ to: "/settings" })}
          onInboxClick={() => void navigate({ to: "/inbox" })}
          onAvatarUpload={(file) => avatarMutation.mutate(file)}
          avatarUploading={avatarMutation.isPending}
        />
      </SidebarFooter>
    </Sidebar>
  );
}
