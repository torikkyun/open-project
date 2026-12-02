import { useEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "cn";

import type { Project } from "@/api/types/projects";
import type { UUID } from "@/api/types/common";
import type { User } from "@/api/types/users";
import { useAuth } from "@/context/auth-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  useAddMember,
  useMemberCandidates,
  useProjectMembers,
  useRemoveMember,
} from "@/services/members.service";
import { useProjectStatuses } from "@/services/statuses.service";
import { useProjectTasks } from "@/services/tasks.service";
import { AddMemberDialog } from "./components/add-member-dialog";
import { MemberDetail } from "./components/member-detail";
import { MemberRoster } from "./components/member-roster";
import { RemoveMemberDialog } from "./components/remove-member-dialog";
import {
  buildWorkload,
  matchesMember,
  overloadedCount,
  sortMembers,
  type MemberWorkload,
} from "./utils/member-workload";

export function ProjectMembers({ project }: { project: Project }) {
  const { user } = useAuth();
  const canManage = !!user && user.id === project.owner_id;
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<UUID | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<User | null>(null);
  const detailRef = useRef<HTMLDivElement | null>(null);

  const membersQuery = useProjectMembers(project.id);
  const candidatesQuery = useMemberCandidates(project.id, canManage);
  const tasksQuery = useProjectTasks(project.id);
  const statusesQuery = useProjectStatuses(project.id);
  const addMutation = useAddMember(project.id);
  const removeMutation = useRemoveMember(project.id);

  const members = useMemo(
    () => sortMembers(membersQuery.data ?? [], project.owner_id),
    [membersQuery.data, project.owner_id],
  );
  const workloads = useMemo(() => {
    if (!tasksQuery.data || !statusesQuery.data) return null;
    return buildWorkload(tasksQuery.data, statusesQuery.data);
  }, [tasksQuery.data, statusesQuery.data]);
  const workloadState: "loading" | "ready" | "error" =
    tasksQuery.error || statusesQuery.error
      ? "error"
      : tasksQuery.isPending || statusesQuery.isPending
        ? "loading"
        : "ready";
  const visible = useMemo(
    () => members.filter((member) => matchesMember(member, query)),
    [members, query],
  );
  const picked = visible.find((member) => member.id === selectedId) ?? null;
  const detail = picked ?? visible[0] ?? null;
  const detailWorkload: MemberWorkload | null =
    detail && workloads
      ? (workloads.get(detail.id) ?? { open: 0, completed: 0, overloaded: false })
      : null;
  const removeWorkload =
    removeTarget && workloads ? (workloads.get(removeTarget.id)?.open ?? 0) : null;
  const queryError = membersQuery.error;

  useEffect(() => {
    if (!picked) return;
    if (window.innerWidth < 768) {
      detailRef.current?.focus();
    }
  }, [picked]);

  function openAddDialog() {
    addMutation.reset();
    setAddOpen(true);
  }

  function confirmRemove() {
    if (!removeTarget) return;
    const target = removeTarget;
    removeMutation.mutate(target.id, {
      onSuccess: () => {
        if (selectedId === target.id) setSelectedId(null);
        setRemoveTarget(null);
      },
    });
  }

  return (
    <section
      aria-label="Thành viên dự án"
      className="flex min-h-0 min-w-0 flex-1 flex-col gap-2"
    >
      {(queryError || removeMutation.error) && (
        <Alert variant="destructive">
          <AlertDescription>
            {(queryError ?? removeMutation.error)?.message}
          </AlertDescription>
        </Alert>
      )}

      <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden rounded-lg border bg-background">
        {membersQuery.isPending ? (
          <p className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Spinner />
            Đang tải thành viên…
          </p>
        ) : members.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
            <p className="text-sm font-medium">Chưa có thành viên nào</p>
            <p className="max-w-64 text-compact text-muted-foreground">
              Thêm người đầu tiên để cùng làm việc trong dự án này.
            </p>
            {canManage && (
              <Button size="sm" className="mt-1" onClick={openAddDialog}>
                <Plus aria-hidden="true" />
                Thêm thành viên
              </Button>
            )}
          </div>
        ) : (
          <>
            <MemberRoster
              members={visible}
              total={members.length}
              ownerId={project.owner_id}
              activeId={detail?.id ?? null}
              workloads={workloads}
              overloadCount={overloadedCount(members, workloads)}
              query={query}
              onQueryChange={setQuery}
              onSelect={setSelectedId}
              onClearQuery={() => setQuery("")}
              canManage={canManage}
              onAdd={openAddDialog}
            />

            <div
              ref={detailRef}
              tabIndex={-1}
              role="region"
              aria-label="Hồ sơ thành viên"
              className={cn(
                "min-h-0 flex-1 flex-col overflow-y-auto bg-background md:static md:z-auto",
                picked
                  ? "absolute inset-0 z-10 flex motion-safe:animate-in motion-safe:slide-in-from-right-2 motion-safe:duration-200"
                  : "hidden md:flex",
              )}
            >
              {detail ? (
                <MemberDetail
                  member={detail}
                  ownerId={project.owner_id}
                  workload={detailWorkload}
                  workloadState={workloadState}
                  canManage={canManage}
                  removing={
                    removeMutation.isPending &&
                    removeMutation.variables === detail.id
                  }
                  onBack={() => setSelectedId(null)}
                  onRemove={() => setRemoveTarget(detail)}
                />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
                  <p className="text-sm font-medium">Không có thành viên phù hợp</p>
                  <p className="max-w-64 text-compact text-muted-foreground">
                    Thử tên hoặc email khác để xem hồ sơ thành viên.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-1"
                    onClick={() => setQuery("")}
                  >
                    Xoá tìm kiếm
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <AddMemberDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        candidates={candidatesQuery.data ?? []}
        loading={candidatesQuery.isPending}
        error={
          candidatesQuery.error?.message ?? addMutation.error?.message ?? null
        }
        pendingId={addMutation.isPending ? (addMutation.variables ?? null) : null}
        onAdd={(userId) =>
          addMutation.mutate(userId, { onSuccess: () => setAddOpen(false) })
        }
      />

      <RemoveMemberDialog
        open={removeTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRemoveTarget(null);
            removeMutation.reset();
          }
        }}
        member={removeTarget}
        openTasks={removeWorkload}
        pending={removeMutation.isPending}
        onConfirm={confirmRemove}
      />
    </section>
  );
}
