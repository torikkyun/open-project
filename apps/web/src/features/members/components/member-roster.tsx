import { useRef, type KeyboardEvent } from "react";
import { Plus, Search, TriangleAlert } from "lucide-react";
import { cn } from "cn";

import type { UUID } from "@/api/types/common";
import type { User } from "@/api/types/users";
import { UserAvatar } from "@/components/common/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MemberWorkload } from "../utils/member-workload";

export function MemberRoster({
  members,
  total,
  ownerId,
  activeId,
  workloads,
  overloadCount,
  query,
  onQueryChange,
  onSelect,
  onClearQuery,
  canManage,
  onAdd,
}: {
  members: User[];
  total: number;
  ownerId: UUID;
  activeId: UUID | null;
  workloads: Map<UUID, MemberWorkload> | null;
  overloadCount: number;
  query: string;
  onQueryChange: (value: string) => void;
  onSelect: (id: UUID) => void;
  onClearQuery: () => void;
  canManage: boolean;
  onAdd: () => void;
}) {
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? members.length - 1
          : Math.min(
              Math.max(index + (event.key === "ArrowDown" ? 1 : -1), 0),
              members.length - 1,
            );
    const target = members[next];
    if (!target) return;
    itemRefs.current[next]?.focus();
    onSelect(target.id);
  }

  return (
    <div className="flex min-h-0 w-full shrink-0 flex-col md:w-72 md:border-r">
      <div className="flex flex-col gap-2 border-b px-3 pt-3 pb-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tracking-tightest">Danh bạ</h2>
            <p className="text-meta text-muted-foreground">
              {total} người
              {overloadCount > 0 && (
                <>
                  {" · "}
                  <span className="text-warning-foreground dark:text-warning">
                    {overloadCount} quá tải
                  </span>
                </>
              )}
            </p>
          </div>
          {canManage && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Thêm thành viên"
              title="Thêm thành viên"
              onClick={onAdd}
            >
              <Plus aria-hidden="true" />
            </Button>
          )}
        </div>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Tìm thành viên"
            aria-label="Tìm thành viên theo tên hoặc email"
            className="h-9 pl-8 sm:h-8"
          />
        </div>
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto px-1.5 py-1.5">
        {members.map((member, index) => {
          const workload = workloads
            ? (workloads.get(member.id) ?? {
                open: 0,
                completed: 0,
                overloaded: false,
              })
            : null;
          const active = activeId === member.id;
          const isOwner = member.id === ownerId;
          return (
            <li key={member.id}>
              <button
                type="button"
                ref={(element) => {
                  itemRefs.current[index] = element;
                }}
                aria-current={active ? "true" : undefined}
                onClick={() => onSelect(member.id)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors duration-100 outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  active
                    ? "bg-muted/70 text-foreground"
                    : "text-foreground hover:bg-muted/40",
                )}
              >
                <UserAvatar user={member} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-compact font-medium">
                    {member.full_name}
                  </span>
                  <span className="truncate text-meta text-muted-foreground">
                    {isOwner ? "Chủ dự án" : "Thành viên"} ·{" "}
                    {workload ? `${workload.open} việc` : "— việc"}
                    {!member.is_active && " · Đã khoá"}
                  </span>
                </span>
                {workload?.overloaded && (
                  <TriangleAlert
                    className="size-3.5 shrink-0 text-warning-foreground dark:text-warning"
                    aria-label="Quá tải"
                  />
                )}
              </button>
            </li>
          );
        })}
        {members.length === 0 && (
          <li className="flex flex-col items-center gap-2 px-2 py-6 text-center">
            <p className="text-meta text-muted-foreground">
              Không tìm thấy thành viên phù hợp.
            </p>
            <Button variant="outline" size="sm" onClick={onClearQuery}>
              Xoá tìm kiếm
            </Button>
          </li>
        )}
      </ul>

      <p className="hidden border-t px-3 py-2 text-meta text-muted-foreground md:block">
        ↑ ↓ để chuyển người · Enter để mở hồ sơ
      </p>
    </div>
  );
}
