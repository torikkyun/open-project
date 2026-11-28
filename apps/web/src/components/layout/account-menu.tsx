import { useRef } from "react";
import { Bell, ChevronsUpDown, LogOut, UserRound } from "lucide-react";

import { assetUrl } from "@/api/client";
import type { User } from "@/api/types/users";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";

export function AccountMenu({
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
