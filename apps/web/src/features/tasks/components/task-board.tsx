import { useMemo, useState } from "react";
import { Plus } from "lucide-react";

import type { Task, TaskUpdate } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";
import type { User } from "@/api/types/users";
import { useDeferredSearch } from "@/hooks/use-deferred-search";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QueryMessage } from "@/components/common/query-message";
import { TaskStatusIcon } from "@/components/common/task-status-icon";
import { useProjectMembers } from "@/services/members.service";
import { useProjectStatuses } from "@/services/statuses.service";
import {
  BOARD_PAGE_SIZE,
  useBoardColumns,
  useProjectTasks,
  useUpdateTask,
  type BoardColumnFilters,
} from "@/services/tasks.service";
import { buildTaskCodes, taskCodeFor } from "@/utils/task-code";
import { groupTasks } from "../utils/task";
import { BoardTaskCard } from "./board/board-task-card";
import { TaskDetailSheet } from "./detail/task-detail-sheet";
import { TaskListFilters } from "./task-list-filters";
import { QuickCreateFooter } from "./list/quick-create-footer";
import { useProjectTasks as useTaskCreateState } from "../hooks/use-project-tasks";
import { boardSiblingOrder } from "../utils/task-list";

export function ProjectTaskBoard({
  projectId,
  projectKey,
}: {
  projectId: UUID;
  projectKey: string;
}) {
  const statusesQuery = useProjectStatuses(projectId);
  const membersQuery = useProjectMembers(projectId);
  const allTasksQuery = useProjectTasks(projectId);
  const statuses = statusesQuery.data ?? [];
  const members = membersQuery.data ?? [];
  const allTasks = allTasksQuery.data ?? [];

  const [search, setSearch] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [detailTaskId, setDetailTaskId] = useState<UUID | null>(null);
  const [limits, setLimits] = useState<Record<string, number>>({});
  const [dragOverColumn, setDragOverColumn] = useState<UUID | null>(null);
  const [createStatusId, setCreateStatusId] = useState<UUID | undefined>();
  const [dragError, setDragError] = useState("");
  const taskState = useTaskCreateState(projectId);
  const normalizedSearch = useDeferredSearch(search);

  const membersById = useMemo(
    () =>
      new Map<UUID, User>(
        members.map((member): [UUID, User] => [member.id, member]),
      ),
    [members],
  );
  const allById = useMemo(
    () =>
      new Map<UUID, Task>(
        allTasks.map((task): [UUID, Task] => [task.id, task]),
      ),
    [allTasks],
  );
  const taskGroups = useMemo(() => groupTasks(allTasks), [allTasks]);
  const codes = useMemo(
    () => buildTaskCodes(allTasks, projectKey),
    [allTasks, projectKey],
  );
  const order = useMemo(
    () => new Map(taskGroups.ordered.map((task, index) => [task.id, index])),
    [taskGroups],
  );
  const statusById = useMemo(
    () => new Map(statuses.map((status) => [status.id, status])),
    [statuses],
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
    ? (allById.get(detailTaskId) ?? tasksById.get(detailTaskId) ?? null)
    : null;
  const detailParentTask = detailTask?.parent_task_id
    ? (allById.get(detailTask.parent_task_id) ??
      tasksById.get(detailTask.parent_task_id) ??
      null)
    : null;

  if (
    statusesQuery.isPending ||
    membersQuery.isPending ||
    allTasksQuery.isPending
  ) {
    return <QueryMessage pending error={null} />;
  }
  if (statusesQuery.error || membersQuery.error || allTasksQuery.error) {
    return (
      <QueryMessage
        pending={false}
        error={
          statusesQuery.error ??
          membersQuery.error ??
          allTasksQuery.error ??
          null
        }
      />
    );
  }

  function changeStatus(task: Task, statusId: UUID) {
    if (task.status_id !== statusId) updateTask(task.id, { status_id: statusId });
  }

  function reorderWithinColumn(source: Task, target: Task) {
    setDragError("");
    if (source.id === target.id) return;
    if (source.status_id !== target.status_id) {
      changeStatus(source, target.status_id);
      return;
    }
    if (source.parent_task_id !== target.parent_task_id) {
      setDragError("Chỉ có thể sắp xếp các công việc cùng cấp và cùng công việc cha.");
      return;
    }
    const taskIds = boardSiblingOrder(allTasks, source, target);
    if (!taskIds) return;
    taskState.reorderMutation.mutate({
      parent_task_id: source.parent_task_id,
      task_ids: taskIds,
    });
  }

  const detailProps = {
    projectId,
    projectKey,
    task: detailTask,
    parentTask: detailParentTask,
    code: detailTask
      ? taskCodeFor(codes, detailTask, projectKey)
      : undefined,
    parentCode: detailParentTask
      ? taskCodeFor(codes, detailParentTask, projectKey)
      : undefined,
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
          <TaskListFilters
            search={search}
            setSearch={setSearch}
            assigneeFilter={assigneeFilter}
            setAssigneeFilter={setAssigneeFilter}
            statusFilter="all"
            setStatusFilter={() => {}}
            members={members}
            statuses={statuses}
            showStatusFilter={false}
          />

          {(updateMutation.error || taskState.createError || taskState.reorderError || dragError || columns.some((column) => column.error)) && (
            <Alert variant="destructive">
              <AlertDescription>{updateMutation.error?.message ?? taskState.createError?.message ?? taskState.reorderError?.message ?? (dragError || columns.find((column) => column.error)?.error?.message)}</AlertDescription>
            </Alert>
          )}

          <div className="min-h-0 min-w-0 flex-1 overflow-auto">
            <div className="flex min-h-full min-w-0 items-stretch gap-3">
              {statuses.map((column, index) => {
                const query = columns[index];
                const columnTasks = [...(query?.data ?? [])].sort(
                  (left, right) =>
                    (order.get(left.id) ?? Number.MAX_SAFE_INTEGER) -
                    (order.get(right.id) ?? Number.MAX_SAFE_INTEGER),
                );
                const limit = limits[column.id] ?? BOARD_PAGE_SIZE;
                const hasMore = columnTasks.length >= limit;
                return (
                  <div
                    role="group"
                    key={column.id}
                    aria-label={column.name}
                    className={`flex min-h-64 w-66 shrink-0 flex-col self-stretch gap-0 overflow-visible rounded-lg bg-muted/40 py-0 ring-1 transition-colors ${
                      dragOverColumn === column.id
                        ? "bg-muted/60 ring-2 ring-ring"
                        : "ring-border/50"
                    }`}
                    onDragEnter={() => setDragOverColumn(column.id)}
                    onDragOver={(event) => {
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                      setDragOverColumn(column.id);
                    }}
                    onDragLeave={(event) => {
                      if (
                        !event.currentTarget.contains(
                          event.relatedTarget as Node | null,
                        )
                      ) {
                        setDragOverColumn(null);
                      }
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      setDragOverColumn(null);
                      const task =
                        tasksById.get(
                          event.dataTransfer.getData("text/plain"),
                        ) ??
                        allById.get(event.dataTransfer.getData("text/plain"));
                      if (task) changeStatus(task, column.id);
                    }}
                  >
                    <div className="sticky top-0 z-10 flex h-8 flex-row items-center justify-between gap-2 bg-muted/40 px-2 py-0 backdrop-blur">
                      <div className="flex min-w-0 items-center gap-1.5 text-meta font-medium tracking-caps text-muted-foreground uppercase">
                        <TaskStatusIcon status={column} />
                        <span className="truncate">{column.name}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Badge variant="secondary" className="tabular-nums">
                          {columnTasks.length}{hasMore ? "+" : ""}
                        </Badge>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Tạo công việc trong ${column.name}`}
                          onClick={() => {
                            setCreateStatusId(column.id);
                            taskState.setQuickCreateTitle("");
                            taskState.setQuickCreateOpen(true);
                          }}
                        >
                          <Plus />
                        </Button>
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-2">
                      {columnTasks.map((task) => {
                        const parent = task.parent_task_id
                          ? allById.get(task.parent_task_id)
                          : null;
                        const children = taskGroups.children.get(task.id) ?? [];
                        const incompleteChildren = children.filter(
                          (child) =>
                            statusById.get(child.status_id)?.category !==
                            "completed",
                        ).length;
                        const assignee = task.assignee_id
                          ? membersById.get(task.assignee_id)
                          : undefined;
                        return (
                          <BoardTaskCard
                            key={task.id}
                            task={task}
                            code={taskCodeFor(codes, task, projectKey)}
                            parent={
                              parent
                                ? {
                                    code: taskCodeFor(
                                      codes,
                                      parent,
                                      projectKey,
                                    ),
                                    title: parent.title,
                                  }
                                : null
                            }
                            childCount={children.length}
                            incompleteChildren={incompleteChildren}
                            assignee={assignee}
                            statuses={statuses}
                            onOpen={() => setDetailTaskId(task.id)}
                            onStatusChange={(status) =>
                              changeStatus(task, status)
                            }
                            onDragStart={(event) => {
                              event.dataTransfer.setData(
                                "text/plain",
                                task.id,
                              );
                              event.dataTransfer.effectAllowed = "move";
                            }}
                            onDrop={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              setDragOverColumn(null);
                              const source = allById.get(event.dataTransfer.getData("text/plain"));
                              if (source) reorderWithinColumn(source, task);
                            }}
                          />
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

          <QuickCreateFooter
            tasks={taskState}
            visibleCount={loadedTasks.length}
            filtered={Boolean(search.trim()) || assigneeFilter !== "all"}
            hasMore={hasMoreInAnyColumn}
            onOpen={() => setCreateStatusId(undefined)}
            createContext={statuses.find((status) => status.id === createStatusId)?.name}
            onSubmit={(event) => {
              event.preventDefault();
              taskState.submitQuickTask(taskState.quickCreateTitle, createStatusId);
            }}
            onRefetch={() => {
              void taskState.refetch();
              columns.forEach((column) => void column.refetch());
            }}
          />
        </section>
      </div>
      <TaskDetailSheet {...detailProps} onClose={closeDetail} />
    </>
  );
}
