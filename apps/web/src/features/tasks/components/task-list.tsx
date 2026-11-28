import {
  Fragment,
  useDeferredValue,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { DragDropProvider, DragOverlay } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import {
  createColumnHelper,
  rowSelectionFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { cn } from "cn";
import { ChevronRight, GripVertical, Plus, RotateCw } from "lucide-react";
import type { Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableCell, TableRow } from "@/components/ui/table";
import { groupTasks, projectKeyPrefix } from "../utils/task";
import { ProjectTaskTable } from "./task-table";
import { QueryMessage } from "@/components/common/query-message";
import { TaskDetailSheet } from "./detail/task-detail-sheet";
import { TaskKeyButton } from "./task-key-button";
import {
  TaskAssigneeCell,
  TaskDueDateCell,
  TaskPriorityMenu,
  TaskStatusMenu,
} from "./task-meta";
import { useProjectTasks } from "../hooks/use-project-tasks";
import { TaskListFilters } from "./task-list-filters";
import { TaskTitleInput } from "./task-title-input";
import type { TaskListContext } from "./task-list-types";
import { moveTask } from "../utils/task-list";

const taskFeatures = tableFeatures({ rowSelectionFeature });
const columnHelper = createColumnHelper<typeof taskFeatures, Task>();

function SortableTaskRow({
  task,
  index,
  disabled,
  draggedGroup,
  hiddenChild,
  children,
}: {
  task: Task;
  index: number;
  disabled: boolean;
  draggedGroup: boolean;
  hiddenChild: boolean;
  children: (handleRef: (element: Element | null) => void) => ReactNode;
}) {
  const { ref, handleRef, isDragging } = useSortable<{
    parentTaskId: UUID | null;
  }>({
    id: task.id,
    index,
    group: task.parent_task_id ?? "root",
    data: { parentTaskId: task.parent_task_id },
    accept: (source) => source.data.parentTaskId === task.parent_task_id,
    disabled,
  });

  return (
    <TableRow
      ref={ref}
      className="group/task-row h-12 data-[dragging=true]:opacity-40 data-[dragged-group=true]:invisible data-[hidden-child=true]:hidden"
      data-dragging={isDragging}
      data-dragged-group={draggedGroup}
      data-hidden-child={hiddenChild}
    >
      {children(handleRef)}
    </TableRow>
  );
}

export function ProjectTaskList({
  projectId,
  projectKey,
}: {
  projectId: UUID;
  projectKey: string;
}) {
  const [search, setSearch] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [rowSelection, setRowSelection] = useState<Record<string, true>>({});
  const [collapsedTasks, setCollapsedTasks] = useState<Record<UUID, true>>({});
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [detailTaskId, setDetailTaskId] = useState<UUID | null>(null);
  const [dragRevision, setDragRevision] = useState(0);

  const tasks = useProjectTasks(projectId);

  const taskGroups = useMemo(() => groupTasks(tasks.tasks), [tasks.tasks]);

  const shortProjectKey = projectKeyPrefix(projectKey);
  const parentTaskIds = taskGroups.roots
    .filter((task) => taskGroups.children.has(task.id))
    .map((task) => task.id);
  const allTasksCollapsed =
    parentTaskIds.length > 0 &&
    parentTaskIds.every((taskId) => collapsedTasks[taskId]);
  const normalizedSearch = useDeferredValue(search).trim().toLocaleLowerCase();
  const visibleTasks = useMemo(() => {
    const matches = (task: Task) =>
      (!normalizedSearch ||
        task.title.toLocaleLowerCase().includes(normalizedSearch)) &&
      (statusFilter === "all" || task.status_id === statusFilter) &&
      (assigneeFilter === "all" ||
        (assigneeFilter === "unassigned"
          ? task.assignee_id === null
          : task.assignee_id === assigneeFilter));
    const result: Task[] = [];
    for (const root of taskGroups.roots) {
      const matchingChildren = (taskGroups.children.get(root.id) ?? []).filter(
        matches,
      );
      if (matches(root) || matchingChildren.length) result.push(root);
      if (
        (matches(root) || matchingChildren.length) &&
        !collapsedTasks[root.id]
      ) {
        result.push(...matchingChildren);
      }
    }
    return result;
  }, [
    taskGroups,
    normalizedSearch,
    statusFilter,
    assigneeFilter,
    collapsedTasks,
  ]);
  const canReorder =
    !normalizedSearch && statusFilter === "all" && assigneeFilter === "all";

  function toggleAllTasks() {
    if (allTasksCollapsed) {
      setCollapsedTasks({});
      return;
    }
    const collapsed: Record<UUID, true> = {};
    for (const taskId of parentTaskIds) collapsed[taskId] = true;
    setCollapsedTasks(collapsed);
  }

  function startTaskBetween(task: Task, nextTask?: Task) {
    const parentTaskId =
      nextTask?.parent_task_id === task.id
        ? task.id
        : nextTask?.parent_task_id === task.parent_task_id
          ? task.parent_task_id
          : null;
    tasks.setNewTask({
      parentTaskId,
      ...(nextTask &&
      (nextTask.parent_task_id === parentTaskId ||
        nextTask.parent_task_id === task.id)
        ? { insertBeforeTaskId: nextTask.id }
        : {}),
      title: "",
      assigneeId: "",
      reporterId: "",
      priority: "none",
      startAt: "",
      dueAt: "",
    });
  }

  function submitNewTask(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!tasks.newTask?.title.trim() || tasks.createPending) return;
    tasks.submitNewTask(tasks.newTask);
  }

  function submitQuickTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    tasks.submitQuickTask(tasks.quickCreateTitle);
  }

  function handleTaskDrop(draggedId: string, targetIndex: number) {
    if (!canReorder) return;
    const draggedTask = tasks.tasks.find((task) => task.id === draggedId);
    if (!draggedTask) return;
    const siblings = draggedTask.parent_task_id
      ? (taskGroups.children.get(draggedTask.parent_task_id) ?? [])
      : taskGroups.roots;
    const from = siblings.findIndex((item) => item.id === draggedId);
    if (
      from < 0 ||
      targetIndex < 0 ||
      targetIndex >= siblings.length ||
      from === targetIndex
    ) {
      return;
    }
    const orderedTasks = moveTask(siblings, from, targetIndex);
    tasks.reorderMutation.mutate({
      parent_task_id: draggedTask.parent_task_id,
      task_ids: orderedTasks.map((item) => item.id),
    });
  }

  const childrenHidden =
    activeTask !== null && activeTask.parent_task_id === null;

  const ctxRef = useRef<TaskListContext>(null!);
  ctxRef.current = {
    canReorder,
    collapsedTasks,
    allTasksCollapsed,
    parentTaskIds,
    members: tasks.members,
    statuses: tasks.statuses,
    membersById: tasks.membersById,
    rowSelection,
    allTasks: tasks.tasks,
    byId: taskGroups.byId,
    visibleTasks,
    children: taskGroups.children,
    memberItems: tasks.memberItems,
    shortProjectKey,
    newTask: tasks.newTask,
    quickCreateOpen: tasks.quickCreateOpen,
    reorderPending: tasks.reorderPending,
    setRowSelection,
    setCollapsedTasks,
    setNewTask: tasks.setNewTask,
    openTaskDetail: setDetailTaskId,
    updateTask: tasks.updateTask,
    toggleAllTasks,
    childrenHidden,
  };

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.display({
          id: "drag",
          header: () => <span className="sr-only">Di chuyển</span>,
          cell: () => null,
        }),
        columnHelper.display({
          id: "work",
          header: () => {
            const c = ctxRef.current;
            const allCollapsed = c.childrenHidden || c.allTasksCollapsed;
            return (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={
                    allCollapsed
                      ? "Mở rộng tất cả công việc"
                      : "Thu gọn tất cả công việc"
                  }
                  title={allCollapsed ? "Mở rộng tất cả" : "Thu gọn tất cả"}
                  disabled={!c.parentTaskIds.length || c.childrenHidden}
                  onClick={c.toggleAllTasks}
                >
                  <ChevronRight
                    className={cn(
                      "transition-transform",
                      allCollapsed ? "" : "rotate-90",
                    )}
                  />
                </Button>
                Công việc
              </div>
            );
          },
          cell: ({ row }) => {
            const c = ctxRef.current;
            const task = row.original;
            const depth = task.parent_task_id ? 1 : 0;
            const hasChildren = (c.children.get(task.id)?.length ?? 0) > 0;
            const isCollapsed =
              c.childrenHidden || Boolean(c.collapsedTasks[task.id]);
            return (
              <div className="flex min-w-0 items-center gap-1.5">
                {depth ? (
                  <span className="ml-5 size-5 shrink-0" />
                ) : hasChildren ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`${isCollapsed ? "Mở rộng" : "Thu gọn"} công việc con của ${task.title}`}
                    title={isCollapsed ? "Mở rộng" : "Thu gọn"}
                    onClick={() =>
                      c.setCollapsedTasks((collapsed) => {
                        const next = { ...collapsed };
                        if (next[task.id]) delete next[task.id];
                        else next[task.id] = true;
                        return next;
                      })
                    }
                  >
                    <ChevronRight
                      className={cn(
                        "transition-transform",
                        isCollapsed ? "" : "rotate-90",
                      )}
                    />
                  </Button>
                ) : (
                  <span className="size-5 shrink-0" />
                )}
                <TaskStatusMenu
                  status={task.status_id}
                  statuses={c.statuses}
                  title={task.title}
                  onChange={(status_id) => c.updateTask(task.id, { status_id })}
                />
                <TaskKeyButton
                  label={`${c.shortProjectKey.toUpperCase()}-${task.task_number}`}
                  onOpen={() => c.openTaskDetail(task.id)}
                />
                <TaskTitleInput task={task} updateTask={c.updateTask} />
                {depth === 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={c.newTask !== null || c.quickCreateOpen}
                    aria-label={`Tạo công việc con cho ${task.title}`}
                    title="Tạo công việc con"
                    className="shrink-0 opacity-0 transition-opacity group-hover/task-row:opacity-100 focus-visible:opacity-100"
                    onClick={() =>
                      c.setNewTask({
                        parentTaskId: task.id,
                        title: "",
                        assigneeId: "",
                        reporterId: "",
                        priority: "none",
                        startAt: "",
                        dueAt: "",
                      })
                    }
                  >
                    <Plus />
                  </Button>
                )}
              </div>
            );
          },
        }),
        columnHelper.display({
          id: "priority",
          header: "Ưu tiên",
          cell: ({ row }) => {
            const c = ctxRef.current;
            return (
              <TaskPriorityMenu
                priority={row.original.priority}
                title={row.original.title}
                onChange={(priority) =>
                  c.updateTask(row.original.id, { priority })
                }
              />
            );
          },
        }),
        columnHelper.display({
          id: "assignee",
          header: "Người thực hiện",
          cell: ({ row }) => {
            const c = ctxRef.current;
            return (
              <TaskAssigneeCell
                task={row.original}
                members={c.members}
                membersById={c.membersById}
                memberItems={c.memberItems}
                onChange={(assigneeId) =>
                  c.updateTask(row.original.id, { assignee_id: assigneeId })
                }
              />
            );
          },
        }),
        columnHelper.display({
          id: "due-date",
          header: "Hạn chót",
          cell: ({ row }) => {
            const c = ctxRef.current;
            const parentDueAt = row.original.parent_task_id
              ? (c.byId.get(row.original.parent_task_id)?.due_at ?? null)
              : null;
            return (
              <TaskDueDateCell
                task={row.original}
                statuses={c.statuses}
                parentDueAt={parentDueAt}
                onChange={(dueAt) =>
                  c.updateTask(row.original.id, { due_at: dueAt })
                }
              />
            );
          },
        }),
      ]),
    [],
  );

  const table = useTable({
    features: taskFeatures,
    data: visibleTasks,
    columns,
    getRowId: (task) => task.id,
    state: { rowSelection },
    onRowSelectionChange: setRowSelection,
  });
  const tableOrderKey = visibleTasks.map((task) => task.id).join(",");
  const headerRows = table.getHeaderGroups().map((group) => ({
    id: group.id,
    cells: group.headers.map((header) => ({
      id: header.id,
      content: header.isPlaceholder ? null : (
        <table.FlexRender header={header} />
      ),
    })),
  }));

  const detailTask =
    tasks.tasks.find((task) => task.id === detailTaskId) ?? null;
  const detailParentTask = detailTask?.parent_task_id
    ? (taskGroups.byId.get(detailTask.parent_task_id) ?? null)
    : null;

  const newTaskRow = tasks.newTask && (
    <TableRow className="h-9 bg-muted/40">
      <TableCell className="w-8 bg-muted/40 py-1 pr-0" />
      <TableCell className="bg-muted/40 py-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="size-5 shrink-0" />
          <Input
            autoFocus
            value={tasks.newTask.title}
            onChange={(event) =>
              tasks.setNewTask({
                ...tasks.newTask!,
                title: event.target.value,
              })
            }
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                const today = new Date().toISOString().split("T")[0];
                tasks.setNewTask({
                  ...tasks.newTask!,
                  startAt: today,
                });
                setTimeout(() => submitNewTask(), 0);
              }
              if (event.key === "Escape") tasks.setNewTask(null);
            }}
            placeholder="Nhập tên công việc và nhấn Enter để tạo"
            aria-label="Tiêu đề công việc mới"
            maxLength={200}
            className="min-w-0 flex-1"
          />
          <Button
            type="button"
            size="sm"
            disabled={!tasks.newTask.title.trim() || tasks.createPending}
            onClick={() => {
              const today = new Date().toISOString().split("T")[0];
              tasks.setNewTask({
                ...tasks.newTask!,
                startAt: today,
              });
              setTimeout(() => submitNewTask(), 0);
            }}
          >
            {tasks.createPending ? "Đang tạo..." : "Tạo"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={tasks.createPending}
            onClick={() => tasks.setNewTask(null)}
          >
            Hủy
          </Button>
        </div>
      </TableCell>
      <TableCell className="bg-muted/40 py-1" />
      <TableCell className="bg-muted/40 py-1" />
      <TableCell className="bg-muted/40 py-1" />
    </TableRow>
  );

  if (tasks.isPending || tasks.error) {
    return <QueryMessage error={tasks.error} pending={tasks.isPending} />;
  }

  return (
    <DragDropProvider
      onDragStart={({ operation }) => {
        const sourceId = operation.source?.id;
        if (typeof sourceId !== "string") return;
        setActiveTask(tasks.tasks.find((task) => task.id === sourceId) ?? null);
      }}
      onDragEnd={({ operation, canceled }) => {
        setActiveTask(null);
        setDragRevision((revision) => revision + 1);
        const source = operation.source;
        if (
          canceled ||
          !source ||
          typeof source.id !== "string" ||
          !isSortable(source)
        ) {
          return;
        }
        handleTaskDrop(source.id, source.index);
      }}
    >
      <section className="flex min-h-0 min-w-0 max-w-full flex-1 flex-col gap-2 overflow-hidden rounded-lg border bg-background p-2">
        <TaskListFilters
          search={search}
          setSearch={setSearch}
          assigneeFilter={assigneeFilter}
          setAssigneeFilter={setAssigneeFilter}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          members={tasks.members}
          statuses={tasks.statuses}
        />

        {(tasks.updateError || tasks.reorderError || tasks.createError) && (
          <p className="text-sm text-destructive" role="alert">
            {tasks.updateError?.message ??
              tasks.reorderError?.message ??
              tasks.createError?.message}
          </p>
        )}
        <ProjectTaskTable
          containerClassName="min-h-0 min-w-0 max-w-full flex-1 overflow-auto"
          className="min-w-[760px]"
          headerClassName="h-8 text-xs text-muted-foreground"
          headerRows={headerRows}
          bodyKey={`${tableOrderKey}-${dragRevision}`}
          emptyState={
            !visibleTasks.length && !tasks.newTask ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-16 text-center text-muted-foreground"
                >
                  Không có công việc phù hợp.
                </TableCell>
              </TableRow>
            ) : null
          }
        >
          {table.getRowModel().rows.map((row) => (
            <Fragment key={row.id}>
              {tasks.newTask?.insertBeforeTaskId === row.original.id &&
                newTaskRow}
              <SortableTaskRow
                task={row.original}
                index={
                  row.original.parent_task_id
                    ? (taskGroups.children
                        .get(row.original.parent_task_id)
                        ?.findIndex((task) => task.id === row.original.id) ??
                      -1)
                    : taskGroups.roots.findIndex(
                        (task) => task.id === row.original.id,
                      )
                }
                draggedGroup={activeTask?.id === row.original.id}
                hiddenChild={
                  childrenHidden && row.original.parent_task_id !== null
                }
                disabled={
                  !canReorder ||
                  tasks.reorderPending ||
                  tasks.newTask !== null ||
                  tasks.quickCreateOpen
                }
              >
                {(handleRef) =>
                  row.getAllCells().map((cell) => {
                    if (cell.column.id === "drag") {
                      return (
                        <TableCell
                          key={cell.id}
                          className="relative w-8 py-1 pr-0"
                        >
                          <div className="flex items-center">
                            <button
                              ref={handleRef}
                              type="button"
                              disabled={
                                !canReorder ||
                                tasks.reorderPending ||
                                tasks.newTask !== null ||
                                tasks.quickCreateOpen
                              }
                              aria-label={`Di chuyển ${row.original.title}`}
                              className="flex size-4 touch-none cursor-grab items-center justify-center rounded text-muted-foreground/30 transition-colors hover:text-foreground group-hover/task-row:text-muted-foreground active:cursor-grabbing disabled:cursor-default"
                            >
                              <GripVertical
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                          {row.index < visibleTasks.length - 1 && (
                            <button
                              type="button"
                              disabled={
                                tasks.newTask !== null ||
                                tasks.quickCreateOpen
                              }
                              aria-label={`Thêm công việc sau ${row.original.title}`}
                              title="Thêm công việc"
                              onClick={() =>
                                startTaskBetween(
                                  row.original,
                                  visibleTasks[row.index + 1],
                                )
                              }
                              className="absolute bottom-0 left-1/2 z-10 flex size-4 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded-full border bg-background text-muted-foreground opacity-0 shadow-sm transition hover:bg-accent hover:text-foreground focus-visible:opacity-100 disabled:hidden group-hover/task-row:opacity-100"
                            >
                              <Plus className="size-3" aria-hidden="true" />
                            </button>
                          )}
                        </TableCell>
                      );
                    }
                    return (
                      <TableCell key={cell.id} className="py-1">
                        <table.FlexRender cell={cell} />
                      </TableCell>
                    );
                  })
                }
              </SortableTaskRow>
            </Fragment>
          ))}
          {tasks.newTask &&
            (!tasks.newTask.insertBeforeTaskId ||
              !visibleTasks.some(
                (task) => task.id === tasks.newTask?.insertBeforeTaskId,
              )) &&
            newTaskRow}
        </ProjectTaskTable>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-sm">
          {tasks.quickCreateOpen ? (
            <form
              className="flex min-w-0 flex-1 items-center gap-2"
              onSubmit={submitQuickTask}
            >
              <Input
                autoFocus
                value={tasks.quickCreateTitle}
                onChange={(event) =>
                  tasks.setQuickCreateTitle(event.target.value)
                }
                onKeyDown={(event) => {
                  if (event.key === "Escape") tasks.setQuickCreateOpen(false);
                }}
                placeholder="Nhập tên công việc"
                aria-label="Tiêu đề công việc mới"
                maxLength={200}
                className="min-w-0 flex-1"
              />
              <Button
                type="submit"
                size="sm"
                disabled={!tasks.quickCreateTitle.trim() || tasks.createPending}
              >
                {tasks.createPending ? "Đang tạo..." : "Tạo"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={tasks.createPending}
                onClick={() => tasks.setQuickCreateOpen(false)}
              >
                Hủy
              </Button>
            </form>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                tasks.setQuickCreateTitle("");
                tasks.setQuickCreateOpen(true);
              }}
              disabled={tasks.newTask !== null}
            >
              <Plus data-icon="inline-start" />
              Tạo công việc
            </Button>
          )}
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>
              {visibleTasks.length} / {tasks.tasks.length} công việc
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Tải lại công việc"
              onClick={() => void tasks.refetch()}
            >
              <RotateCw />
            </Button>
          </div>
        </div>
      </section>
      <TaskDetailSheet
        projectId={projectId}
        projectKey={shortProjectKey}
        task={detailTask}
        parentTask={detailParentTask}
        members={tasks.members}
        membersById={tasks.membersById}
        updateTask={tasks.updateTask}
        onClose={() => setDetailTaskId(null)}
        error={tasks.updateError}
      />
      <DragOverlay>
        {activeTask && (
          <div
            aria-hidden="true"
            className="w-fit max-w-[calc(100vw-2rem)] overflow-hidden rounded-md border bg-background shadow-lg"
          >
            <div className="flex items-center gap-2 px-3 py-2 text-sm">
              <span className="font-mono text-xs text-muted-foreground">
                {shortProjectKey.toUpperCase()}-{activeTask.task_number}
              </span>
              <span className="truncate">{activeTask.title}</span>
            </div>
            {activeTask.parent_task_id === null &&
              !collapsedTasks[activeTask.id] &&
              (taskGroups.children.get(activeTask.id) ?? []).map((child) => (
                <div
                  key={child.id}
                  className="flex items-center gap-2 border-t px-3 py-2 pl-8 text-sm text-muted-foreground"
                >
                  <span className="font-mono text-xs">
                    {shortProjectKey.toUpperCase()}-{child.task_number}
                  </span>
                  <span className="truncate">{child.title}</span>
                </div>
              ))}
          </div>
        )}
      </DragOverlay>
    </DragDropProvider>
  );
}
