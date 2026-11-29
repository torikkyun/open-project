import { useMemo, useState } from "react";
import { RotateCw } from "lucide-react";

import type { Task, TaskUpdate } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";
import type { User } from "@/api/types/users";
import { useDeferredSearch } from "@/hooks/use-deferred-search";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { UserAvatar } from "@/components/common/user-avatar";
import { QueryMessage } from "@/components/common/query-message";
import { useProjectMembers } from "@/services/members.service";
import { useProjectStatuses } from "@/services/statuses.service";
import {
  BOARD_PAGE_SIZE,
  useBoardColumns,
  useUpdateTask,
  type BoardColumnFilters,
} from "@/services/tasks.service";
import { TaskDetailSheet } from "./detail/task-detail-sheet";
import { TaskStatusMenu } from "./task-meta";
import { formatDate } from "@/utils/dates";

export function ProjectTaskBoard({
  projectId,
  projectKey,
}: {
  projectId: UUID;
  projectKey: string;
}) {
  const statusesQuery = useProjectStatuses(projectId);
  const membersQuery = useProjectMembers(projectId);
  const statuses = statusesQuery.data ?? [];
  const members = membersQuery.data ?? [];

  const [search, setSearch] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [detailTaskId, setDetailTaskId] = useState<UUID | null>(null);
  const [limits, setLimits] = useState<Record<string, number>>({});
  const normalizedSearch = useDeferredSearch(search);

  const membersById = useMemo(
    () =>
      new Map<UUID, User>(
        members.map((member): [UUID, User] => [member.id, member]),
      ),
    [members],
  );

  const columnFilters = useMemo<BoardColumnFilters>(
    () => ({
      q: normalizedSearch || undefined,
      unassigned: assigneeFilter === "unassigned" ? true : undefined,
      assigneeId:
        assigneeFilter !== "all" && assigneeFilter !== "unassigned"
          ? assigneeFilter
          : null,
    }),
    [normalizedSearch, assigneeFilter],
  );

  const columns = useBoardColumns(projectId, statuses, columnFilters, limits);
  const updateMutation = useUpdateTask(projectId, statuses);
  const updateTask = (taskId: UUID, changes: TaskUpdate) =>
    updateMutation.mutate({ taskId, changes });

  const loadedTasks = useMemo(
    () => columns.flatMap((column) => column.data ?? []),
    [columns],
  );
  const tasksById = useMemo(
    () =>
      new Map<UUID, Task>(
        loadedTasks.map((task): [UUID, Task] => [task.id, task]),
      ),
    [loadedTasks],
  );
  const hasMoreInAnyColumn = statuses.some((status, index) => {
    const limit = limits[status.id] ?? BOARD_PAGE_SIZE;
    return (columns[index]?.data?.length ?? 0) >= limit;
  });

  const detailTask = detailTaskId
    ? (tasksById.get(detailTaskId) ?? null)
    : null;
  const detailParentTask = detailTask?.parent_task_id
    ? (tasksById.get(detailTask.parent_task_id) ?? null)
    : null;

  if (statusesQuery.isPending || membersQuery.isPending) {
    return <QueryMessage pending error={null} />;
  }
  if (statusesQuery.error || membersQuery.error) {
    return <QueryMessage pending={false} error={statusesQuery.error ?? membersQuery.error ?? null} />;
  }

  function changeStatus(task: Task, statusId: UUID) {
    if (task.status_id !== statusId) updateTask(task.id, { status_id: statusId });
  }

  const detailProps = {
    projectId,
    projectKey,
    task: detailTask,
    parentTask: detailParentTask,
    members,
    membersById,
    updateTask,
    error: updateMutation.error,
  };
  const closeDetail = () => setDetailTaskId(null);

  return (
    <>
      <div className="flex min-h-0 min-w-0 max-w-full flex-1 gap-3 overflow-hidden">
        <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-hidden p-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm công việc"
              aria-label="Tìm công việc"
              className="h-7 min-w-44 flex-1 border-transparent bg-transparent px-2 text-sm hover:border-input focus-visible:border-ring sm:max-w-xs"
            />
            <NativeSelect
              value={assigneeFilter}
              onChange={(event) => setAssigneeFilter(event.target.value)}
              aria-label="Lọc theo người thực hiện"
              size="sm"
              className="w-auto min-w-0 [&>select]:border-transparent [&>select]:bg-transparent [&>select]:pl-2 [&>select:hover]:border-input"
            >
              <NativeSelectOption value="all">
                Tất cả người thực hiện
              </NativeSelectOption>
              <NativeSelectOption value="unassigned">
                Chưa phân công
              </NativeSelectOption>
              {members.map((member) => (
                <NativeSelectOption key={member.id} value={member.id}>
                  {member.full_name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>

          {updateMutation.error && (
            <Alert variant="destructive">
              <AlertDescription>{updateMutation.error.message}</AlertDescription>
            </Alert>
          )}

          <div className="min-h-0 min-w-0 flex-1 overflow-auto">
            <div className="flex min-w-0 items-start gap-3">
              {statuses.map((column, index) => {
                const query = columns[index];
                const columnTasks = query?.data ?? [];
                const limit = limits[column.id] ?? BOARD_PAGE_SIZE;
                const hasMore = columnTasks.length >= limit;
                return (
                  <div
                    role="group"
                    key={column.id}
                    aria-label={column.name}
                    className="min-h-64 w-66 shrink-0 gap-0 overflow-visible rounded-lg bg-muted/40 py-0 ring-1 ring-border/50"
                    onDragOver={(event) => {
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      const task = tasksById.get(
                        event.dataTransfer.getData("text/plain"),
                      );
                      if (task) changeStatus(task, column.id);
                    }}
                  >
                    <div className="sticky top-0 z-10 flex h-8 flex-row items-center justify-between gap-2 bg-muted/40 px-2 py-0 backdrop-blur">
                      <div className="text-meta font-medium tracking-caps text-muted-foreground uppercase">
                        {column.name}
                      </div>
                      <Badge variant="secondary" className="tabular-nums">
                        {columnTasks.length}
                        {hasMore ? "+" : ""}
                      </Badge>
                    </div>
                    <div className="flex flex-col gap-2 p-2">
                      {columnTasks.map((task) => {
                        const parent = task.parent_task_id
                          ? tasksById.get(task.parent_task_id)
                          : undefined;
                        const assignee = task.assignee_id
                          ? membersById.get(task.assignee_id)
                          : undefined;
                        return (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={(event) => {
                              event.dataTransfer.setData("text/plain", task.id);
                              event.dataTransfer.effectAllowed = "move";
                            }}
                            onClick={(event) => {
                              if (
                                (event.target as HTMLElement).closest(
                                  "button, a, input",
                                )
                              ) {
                                return;
                              }
                              setDetailTaskId(task.id);
                            }}
                            className="cursor-grab gap-2 rounded-xl bg-background py-2 text-sm text-card-foreground shadow-card ring-1 ring-border/60 transition duration-150 ease-out hover:-translate-y-px hover:shadow-lift active:cursor-grabbing motion-reduce:transform-none motion-reduce:transition-none"
                          >
                            <div className="flex flex-col gap-1.5 px-2.5">
                              {parent && (
                                <p className="truncate text-xs text-muted-foreground">
                                  {parent.title}
                                </p>
                              )}
                              <div className="flex items-start justify-between gap-1">
                                <h3 className="line-clamp-2 min-w-0 text-sm font-medium">
                                  {task.title}
                                </h3>
                                <TaskStatusMenu
                                  status={task.status_id}
                                  statuses={statuses}
                                  title={task.title}
                                  onChange={(status) =>
                                    changeStatus(task, status)
                                  }
                                />
                              </div>
                              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                                <span className="flex min-w-0 items-center gap-1.5">
                                  {assignee ? (
                                    <UserAvatar user={assignee} />
                                  ) : null}
                                  <span className="truncate">
                                    {assignee?.full_name ?? "Chưa giao"}
                                  </span>
                                </span>
                                {task.due_at && (
                                  <span className="shrink-0 tabular-nums">
                                    {formatDate(task.due_at)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {query?.isPending ? (
                        <p className="py-4 text-center text-xs text-muted-foreground">
                          Đang tải...
                        </p>
                      ) : null}

                      {hasMore ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 w-full justify-center text-xs text-muted-foreground"
                          onClick={() =>
                            setLimits((current) => ({
                              ...current,
                              [column.id]:
                                (current[column.id] ?? BOARD_PAGE_SIZE) +
                                BOARD_PAGE_SIZE,
                            }))
                          }
                        >
                          Tải thêm
                        </Button>
                      ) : null}

                      {!query?.isPending && columnTasks.length === 0 && (
                        <p className="py-6 text-center text-xs text-muted-foreground">
                          Chưa có công việc
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2 text-meta text-muted-foreground">
            <span className="tabular-nums">
              {loadedTasks.length} công việc đang hiển thị
              {hasMoreInAnyColumn ? " · bấm “Tải thêm” để xem tiếp" : ""}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Tải lại công việc"
              onClick={() => columns.forEach((column) => void column.refetch())}
            >
              <RotateCw />
            </Button>
          </div>
        </section>
      </div>
      <TaskDetailSheet {...detailProps} onClose={closeDetail} />
    </>
  );
}
