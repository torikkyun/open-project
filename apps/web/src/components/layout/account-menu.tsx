import { useRef } from "react";
import { Bell, ChevronsUpDown, LogOut, UserRound } from "lucide-react";

import { assetUrl } from "@/api/client";
import type { User } from "@/api/types/users";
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

export function AccountMenu({
  user,
  logout,
  onAccountClick,
  onInboxClick,
  onAvatarUpload,
  avatarUploading,
}: {
  user: User;
  logout: () => void;
  onAccountClick: () => void;
  onInboxClick: () => void;
  onAvatarUpload: (file: File) => void;
  avatarUploading: boolean;
}) {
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
            <button
              type="button"
              aria-label="Tài khoản"
              className="flex w-full items-center gap-2 rounded-lg bg-background/70 p-1.5 text-left ring-1 ring-border/50 transition-colors duration-150 hover:bg-background data-[state=open]:bg-background"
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
          <span className="grid min-w-0 flex-1 text-left leading-tight">
            <span className="truncate text-compact font-medium">
              {user.full_name}
            </span>
            <span className="truncate text-meta text-muted-foreground">
              {user.email}
            </span>
          </span>
          <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
          {avatarUploading ? (
            <span className="sr-only">Đang tải ảnh đại diện...</span>
          ) : null}
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-56">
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
            <DropdownMenuItem onClick={() => avatarInputRef.current?.click()}>
              <UserRound />
              Đổi ảnh đại diện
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
