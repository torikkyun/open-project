import { Crown, ShieldCheck, TriangleAlert } from "lucide-react";
import { cn } from "cn";

import type { User } from "@/api/types/users";
import { WORKLOAD_LIMIT } from "../utils/member-workload";

export function ProjectRoleChip({
  isOwner,
  className,
}: {
  isOwner: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-1.5 text-meta font-medium ring-1 ring-inset",
        isOwner
          ? "bg-primary/10 text-primary ring-primary/25"
          : "bg-muted text-muted-foreground ring-transparent",
        className,
      )}
    >
      {isOwner && <Crown className="size-3" aria-hidden="true" />}
      {isOwner ? "Chủ dự án" : "Thành viên"}
    </span>
  );
}

export function SystemRoleChip({ role }: { role: User["role"] }) {
  const isAdmin = role === "admin";
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-1.5 text-meta font-medium ring-1 ring-inset",
        isAdmin
          ? "bg-secondary text-secondary-foreground ring-border/70"
          : "bg-muted text-muted-foreground ring-transparent",
      )}
    >
      {isAdmin && <ShieldCheck className="size-3" aria-hidden="true" />}
      {isAdmin ? "Quản trị" : "Nhân viên"}
    </span>
  );
}

export function MemberStatus({
  isActive,
  showLabel = true,
}: {
  isActive: boolean;
  showLabel?: boolean;
}) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-meta text-muted-foreground">
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          isActive ? "bg-primary" : "bg-muted-foreground/50",
        )}
      />
      <span className={cn("truncate", !showLabel && "sr-only")}>
        {isActive ? "Đang hoạt động" : "Đã khoá"}
      </span>
    </span>
  );
}

export function OverloadTag() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-warning/15 px-1.5 py-0.5 text-meta font-medium text-warning-foreground dark:text-warning">
      <TriangleAlert className="size-3" aria-hidden="true" />
      Quá tải
    </span>
  );
}

/** Thước tải cố định 10 vạch: đọc được trong danh sách hẹp mà không cần thanh động. */
export function WorkloadTicks({
  open,
  className,
}: {
  open: number;
  className?: string;
}) {
  const filled = Math.min(open, WORKLOAD_LIMIT);
  const overloaded = open > WORKLOAD_LIMIT;
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)}>
      <span aria-hidden="true" className="inline-flex items-end gap-0.5">
        {Array.from({ length: WORKLOAD_LIMIT }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-3 w-1 rounded-full",
              index < filled
                ? overloaded
                  ? "bg-warning"
                  : "bg-primary/70"
                : "bg-muted-foreground/20",
            )}
          />
        ))}
      </span>
      <span className="sr-only">
        {open} trên {WORKLOAD_LIMIT} công việc đang mở
      </span>
    </span>
  );
}
