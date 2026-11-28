import {
  Outlet,
  createFileRoute,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Project } from "@/api/types/projects";
import type { User } from "@/api/types/users";
import { assetUrl } from "@/api/client";
import { createProject, listProjects } from "@/api/endpoints/projects";
import { unreadNotificationCount } from "@/api/endpoints/notifications";
import { updateAvatar } from "@/api/endpoints/users";
import { useAuth } from "@/context/auth-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  Bell,
  CheckSquare,
  ChevronsUpDown,
  FolderKanban,
  LogOut,
  Plus,
  UserRound,
  Users,
} from "lucide-react";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

function AppLayout() {
  return <ProtectedApp />;
}

function AccountMenu({
  user,
  logout,
  onAccountClick,
  onInboxClick,
  onAvatarUpload,
}: {
  user: User;
  logout: () => void;
  onAccountClick: () => void;
  onInboxClick: () => void;
  onAvatarUpload: (file: File) => void;
  avatarUploading: boolean;
}) {
  const { isMobile } = useSidebar();
  const avatarInputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onAvatarUpload(file);
          event.target.value = "";
        }}
      />
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <SidebarMenuButton
              size="default"
              tooltip="Tài khoản"
              className="group-data-[collapsible=icon]:justify-center data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            />
          }
        >
          <Avatar size="sm">
            {user.avatar_url && (
              <AvatarImage src={assetUrl(user.avatar_url)} alt="" />
            )}
            <AvatarFallback>
              {user.full_name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <span className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate font-medium">{user.full_name}</span>
            <span className="truncate text-xs text-muted-foreground">
              {user.email}
            </span>
          </span>
          <ChevronsUpDown className="ml-auto size-4 group-data-[collapsible=icon]:hidden" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side={isMobile ? "top" : "right"}
          align="start"
          className="w-56"
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel className="font-normal">
              <div className="flex items-center gap-2">
                <Avatar size="sm">
                  {user.avatar_url && (
                    <AvatarImage src={assetUrl(user.avatar_url)} alt="" />
                  )}
                  <AvatarFallback>
                    {user.full_name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="grid text-left text-sm">
                  <span className="truncate font-medium">{user.full_name}</span>
                  <span className="truncate text-xs">{user.email}</span>
                </div>
              </div>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={onAccountClick}>
              <UserRound />
              Cài đặt
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onInboxClick}>
              <Bell />
              Thông báo
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout}>
              <LogOut />
              Đăng xuất
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

function ProtectedApp() {
  const { loading, user, logout } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const queryClient = useQueryClient();
  const projectsQuery = useQuery({
    queryKey: ["projects"],
    queryFn: listProjects,
    enabled: !!user,
  });
  const unreadQuery = useQuery({
    queryKey: ["notification-count", user?.id],
    queryFn: unreadNotificationCount,
    enabled: !!user,
    refetchInterval: 30_000,
  });
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const avatarMutation = useMutation({
    mutationFn: updateAvatar,
    onSuccess: (nextUser) => {
      queryClient.setQueryData(["auth", "currentUser"], nextUser);
    },
  });
  const createProjectMutation = useMutation({
    mutationFn: createProject,
    onSuccess: (project) => {
      queryClient.setQueryData<Project[]>(["projects"], (projects) => [
        project,
        ...(projects ?? []),
      ]);
      setCreateProjectOpen(false);
      void navigate({
        to: "/projects/$projectId",
        params: { projectId: project.id },
      });
    },
  });

  useEffect(() => {
    if (!loading && !user) void navigate({ to: "/login", replace: true });
  }, [loading, navigate, user]);

  if (loading || !user) {
    return (
      <main className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        Đang kiểm tra phiên đăng nhập...
      </main>
    );
  }

  const projects = projectsQuery.data ?? [];

  return (
    <SidebarProvider
      style={{ "--sidebar-width": "15rem" } as CSSProperties}
      className="h-svh overflow-hidden"
    >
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
                      <Badge variant="secondary" className="ml-auto">{unreadQuery.data.count}</Badge>
                    )}
                    {unreadQuery.error && (
                      <span className="sr-only">Không thể tải số thông báo chưa đọc.</span>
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
                  <SidebarMenuButton
                    tooltip="Tạo dự án"
                    onClick={() => setCreateProjectOpen(true)}
                  >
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
      <SidebarInset className="h-svh overflow-hidden">
        <SidebarTrigger className="fixed top-3 left-3 z-40 rounded-full border bg-background shadow-md md:hidden" />
        <Outlet />
      </SidebarInset>
      <Dialog
        open={createProjectOpen}
        onOpenChange={(open) => {
          setCreateProjectOpen(open);
          if (!open) createProjectMutation.reset();
        }}
      >
        <DialogContent>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const data = new FormData(event.currentTarget);
              createProjectMutation.mutate(
                {
                  name: String(data.get("name")),
                  project_key: String(data.get("project_key")).trim(),
                  description:
                    String(data.get("description") ?? "").trim() || null,
                },
                {
                  onSuccess: () => form.reset(),
                },
              );
            }}
            className="flex flex-col gap-4"
          >
            <DialogHeader>
              <DialogTitle>Tạo dự án</DialogTitle>
              <DialogDescription>
                Nhập tên, mã và mô tả cho dự án mới.
              </DialogDescription>
            </DialogHeader>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="create-project-name">Tên dự án</FieldLabel>
                <Input
                  id="create-project-name"
                  name="name"
                  placeholder="Tên dự án"
                  required
                  maxLength={160}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="create-project-key">Mã dự án</FieldLabel>
                <Input
                  id="create-project-key"
                  name="project_key"
                  placeholder="Ví dụ: SAM"
                  required
                  minLength={2}
                  maxLength={10}
                  pattern="[A-Za-z][A-Za-z0-9]*"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="create-project-description">
                  Mô tả
                </FieldLabel>
                <Input
                  id="create-project-description"
                  name="description"
                  placeholder="Không bắt buộc"
                />
              </Field>
            </FieldGroup>
            {createProjectMutation.error && (
              <p role="alert" className="text-sm text-destructive">
                {createProjectMutation.error.message}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={createProjectMutation.isPending}
                onClick={() => setCreateProjectOpen(false)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={createProjectMutation.isPending}>
                {createProjectMutation.isPending
                  ? "Đang tạo..."
                  : "Tạo dự án"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
