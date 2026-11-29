import type { User } from "@/api/types/users";
import { assetUrl } from "@/api/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

function initials(fullName: string) {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  // Lấy theo grapheme để tên bắt đầu bằng emoji không tạo ra ký tự lỗi.
  const first = [...words[0]][0] ?? "";
  const last = words.length > 1 ? ([...words[words.length - 1]][0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

export function UserAvatar({
  user,
  size = "sm",
  className,
}: {
  user?: User | null;
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const name = user?.full_name ?? "";
  return (
    <Avatar size={size} className={className}>
      {user?.avatar_url && (
        <AvatarImage src={assetUrl(user.avatar_url)} alt="" />
      )}
      <AvatarFallback aria-hidden={!name} title={name || undefined}>
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
