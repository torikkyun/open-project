import { Link, useLocation } from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  FolderKanbanIcon,
  HardDriveIcon,
  LayoutDashboardIcon,
  MailIcon,
  PlugIcon,
  ScrollTextIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"

import { UserMenu } from "@/components/layout/user-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
  SidebarRail,
} from "@/components/ui/sidebar"
import type { Me } from "@/api/types"

type NavItem = {
  to:
    | "/"
    | "/god/users"
    | "/god/roles"
    | "/god/projects"
    | "/god/storage"
    | "/god/email-templates"
    | "/god/integrations"
    | "/god/audit-log"
  label: string
  icon: LucideIcon
}

const DASHBOARD: NavItem[] = [{ to: "/", label: "Bảng điều khiển", icon: LayoutDashboardIcon }]

const GOD: NavItem[] = [
  { to: "/god/users", label: "Người dùng", icon: UsersIcon },
  { to: "/god/roles", label: "Phân quyền", icon: ShieldCheckIcon },
  { to: "/god/projects", label: "Dự án", icon: FolderKanbanIcon },
  { to: "/god/storage", label: "Storage", icon: HardDriveIcon },
  { to: "/god/email-templates", label: "Email template", icon: MailIcon },
  { to: "/god/integrations", label: "Integration", icon: PlugIcon },
  { to: "/god/audit-log", label: "Audit log", icon: ScrollTextIcon },
]

export function AppSidebar({ me, godMode }: { me: Me; godMode: boolean }) {
  const pathname = useLocation({ select: (location) => location.pathname })
  const items = godMode ? GOD : DASHBOARD

  return (
    <Sidebar variant="floating" collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link to="/" />}>
              <Avatar>
                <AvatarFallback>PM</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">Project Manager</span>
                <span className="truncate text-xs text-muted-foreground">
                  {godMode ? "God mode" : "Dashboard"}
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{godMode ? "Quản trị" : "Không gian làm việc"}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton
                    render={<Link to={item.to} />}
                    isActive={pathname === item.to}
                    tooltip={item.label}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        {godMode && (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton render={<Link to="/" />} tooltip="Về dashboard">
                <ArrowLeftIcon />
                <span>Về dashboard</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        )}
        <UserMenu me={me} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
