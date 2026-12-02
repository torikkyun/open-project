import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Copy, Trash2 } from "lucide-react";
import { cn } from "cn";

import type { UUID } from "@/api/types/common";
import type { User } from "@/api/types/users";
import { UserAvatar } from "@/components/common/user-avatar";
import { Button } from "@/components/ui/button";
import {
  MemberStatus,
  OverloadTag,
  ProjectRoleChip,
  SystemRoleChip,
  WorkloadTicks,
} from "./member-badges";
import { WORKLOAD_LIMIT, type MemberWorkload } from "../utils/member-workload";

export function MemberDetail({
  member,
  ownerId,
  workload,
  workloadState,
  canManage,
  removing,
  onBack,
  onRemove,
}: {
  member: User;
  ownerId: UUID;
  workload: MemberWorkload | null;
  workloadState: "loading" | "ready" | "error";
  canManage: boolean;
  removing: boolean;
  onBack: () => void;
  onRemove: () => void;
}) {
  const isOwner = member.id === ownerId;
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(member.email);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopyState("idle"), 2200);
  }

  const remaining = workload ? Math.max(WORKLOAD_LIMIT - workload.open, 0) : 0;

  return (
    <div className="flex min-h-full flex-col gap-4 p-4">
      <div className="md:hidden">
        <Button variant="ghost" size="sm" className="-ml-2" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          Danh bạ
        </Button>
      </div>

      <header className="flex items-start gap-3">
        <UserAvatar user={member} className="size-14" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold tracking-tightest">
            {member.full_name}
          </h2>
          <p className="truncate text-compact text-muted-foreground">
            {member.email}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <ProjectRoleChip isOwner={isOwner} />
            <MemberStatus isActive={member.is_active} />
          </div>
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-muted/40 px-2.5 py-2">
          <dt className="text-meta tracking-caps text-muted-foreground uppercase">
            Vai trò dự án
          </dt>
          <dd className="mt-0.5">
            <ProjectRoleChip isOwner={isOwner} />
          </dd>
        </div>
        <div className="rounded-lg bg-muted/40 px-2.5 py-2">
          <dt className="text-meta tracking-caps text-muted-foreground uppercase">
            Vai trò hệ thống
          </dt>
          <dd className="mt-0.5">
            <SystemRoleChip role={member.role} />
          </dd>
        </div>
        <div className="rounded-lg bg-muted/40 px-2.5 py-2">
          <dt className="text-meta tracking-caps text-muted-foreground uppercase">
            Trạng thái
          </dt>
          <dd className="mt-0.5">
            <MemberStatus isActive={member.is_active} />
          </dd>
        </div>
        <div className="rounded-lg bg-muted/40 px-2.5 py-2">
          <dt className="text-meta tracking-caps text-muted-foreground uppercase">
            Việc đang mở
          </dt>
          <dd className="mt-0.5 text-compact font-medium tabular-nums">
            {workload ? workload.open : "—"}
          </dd>
        </div>
      </dl>

      <div
        className={cn(
          "flex flex-col gap-2 rounded-lg px-3 py-2.5",
          workload?.overloaded ? "bg-warning/10" : "bg-muted/40",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-compact font-medium">Tải công việc</p>
          <span className="text-meta tabular-nums text-muted-foreground">
            {workload ? `${workload.open}/${WORKLOAD_LIMIT} việc` : "—"}
          </span>
        </div>
        {workload && <WorkloadTicks open={workload.open} />}
        <p
          className={cn(
            "text-meta",
            workload?.overloaded
              ? "text-warning-foreground dark:text-warning"
              : "text-muted-foreground",
          )}
        >
          {workloadState === "loading"
            ? "Đang tính tải từ công việc của dự án…"
            : workloadState === "error"
              ? "Không tải được số việc đang mở."
              : !workload || workload.open === 0
                ? "Chưa có việc nào được giao."
                : workload.overloaded
                  ? `Vượt ngưỡng ${workload.open - WORKLOAD_LIMIT} việc. Nên san bớt trước khi giao thêm.`
                  : `Còn nhận được ${remaining} việc nữa trước ngưỡng quá tải.`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t pt-3">
        <Button variant="outline" size="sm" onClick={() => void copyEmail()}>
          <Copy aria-hidden="true" />
          {copyState === "copied"
            ? "Đã sao chép"
            : copyState === "failed"
              ? "Không sao chép được"
              : "Sao chép email"}
        </Button>
        <span className="sr-only" aria-live="polite">
          {copyState === "copied"
            ? `Đã sao chép ${member.email}`
            : copyState === "failed"
              ? `Không sao chép được. Email là ${member.email}`
              : ""}
        </span>

        {isOwner ? (
          <p className="text-meta text-muted-foreground">
            Chủ dự án không thể xoá khỏi dự án.
          </p>
        ) : canManage ? (
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            disabled={removing}
            onClick={onRemove}
          >
            <Trash2 aria-hidden="true" />
            {removing ? "Đang xoá…" : "Xoá khỏi dự án"}
          </Button>
        ) : (
          <p className="text-meta text-muted-foreground">
            Chỉ chủ sở hữu dự án mới xoá được thành viên.
          </p>
        )}
        {workload?.overloaded && <OverloadTag />}
      </div>
    </div>
  );
}
