import { Fragment, useMemo } from "react";
import { DragDropProvider } from "@dnd-kit/react";
import { isSortable } from "@dnd-kit/react/sortable";
import { useTable } from "@tanstack/react-table";
import { GripVertical, Plus } from "lucide-react";
import type { UUID } from "@/api/types/common";
import { TableCell, TableRow } from "@/components/ui/table";
import { QueryMessage } from "@/components/common/query-message";
import { ProjectTaskTable } from "./task-table";
import { TaskDetailSheet } from "./detail/task-detail-sheet";
import { useTaskListState } from "../hooks/use-task-list-state";
import { TaskListFilters } from "./task-list-filters";
import { TaskDragOverlay } from "./list/task-drag-overlay";
import { NewTaskRow } from "./list/new-task-row";
import { QuickCreateFooter } from "./list/quick-create-footer";
import { SortableTaskRow } from "./list/sortable-task-row";
import { createTaskColumns } from "./list/task-columns";
import { taskFeatures } from "./task-table-features";
import { taskCodeFor } from "@/utils/task-code";
import { isHiddenChild, isOrphanTask } from "../utils/task-view";
import { TaskBulkActions } from "./task-bulk-actions";

export function ProjectTaskList({
  projectId,
  projectKey,
}: {
  projectId: UUID;
  projectKey: string;
}) {
  const {
    tasks,
    taskGroups,
    taskCodes,
    shortProjectKey,
    search,
    setSearch,
    assigneeFilter,
    setAssigneeFilter,
    statusFilter,
    setStatusFilter,
    rowSelection,
    setRowSelection,
    collapsedTasks,
    activeTask,
    setActiveTask,
    detailTaskId,
    setDetailTaskId,
    dragRevision,
    dragError,
    setDragRevision,
    visibleTasks,
    canReorder,
    hiddenChildId,
    submitNewTask,
    submitQuickTask,
    startTaskBetween,
    handleTaskDrop,
    ctxRef,
  } = useTaskListState(projectId, projectKey);

  const columns = useMemo(() => createTaskColumns(ctxRef), []);

  const table = useTable({
    features: taskFeatures,
    data: visibleTasks,
    columns,
    getRowId: (task) => task.id,
    state: { rowSelection },
    onRowSelectionChange: setRowSelection,
  });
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

  const newTaskRow = tasks.newTask ? (
    <NewTaskRow tasks={tasks} onSubmit={() => submitNewTask()} />
  ) : null;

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
      <section className="flex min-h-0 min-w-0 max-w-full flex-1 flex-col gap-2 overflow-hidden p-1.5">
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
        <TaskBulkActions
          projectId={projectId}
          tasks={visibleTasks.filter((task) => rowSelection[task.id])}
          statuses={tasks.statuses}
          members={tasks.members}
          setSelection={setRowSelection}
        />
        {dragError && <p className="text-sm text-destructive" role="alert">{dragError}</p>}
        <p className="text-xs text-muted-foreground sm:hidden">Vuốt ngang để xem thêm cột →</p>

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
          bodyKey={dragRevision}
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
              {tasks.newTask?.displayBeforeTaskId === row.original.id &&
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
                hiddenChild={isHiddenChild(row.original, hiddenChildId)}
                disabled={
                  !canReorder ||
                  tasks.reorderPending ||
                  tasks.newTask !== null ||
                  tasks.quickCreateOpen ||
                  isOrphanTask(row.original, taskGroups.byId)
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
                                tasks.quickCreateOpen ||
                                isOrphanTask(row.original, taskGroups.byId)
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
                          {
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
                          }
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
            (!tasks.newTask.displayBeforeTaskId ||
              !visibleTasks.some(
                (task) => task.id === tasks.newTask?.displayBeforeTaskId,
              )) &&
            newTaskRow}
        </ProjectTaskTable>

        <QuickCreateFooter
          tasks={tasks}
          visibleCount={visibleTasks.length}
          filtered={Boolean(search.trim()) || assigneeFilter !== "all" || statusFilter !== "all"}
          onSubmit={submitQuickTask}
        />
      </section>
      <TaskDetailSheet
        projectId={projectId}
        projectKey={shortProjectKey}
        task={detailTask}
        parentTask={detailParentTask}
        code={
          detailTask
            ? taskCodeFor(taskCodes, detailTask, shortProjectKey)
            : undefined
        }
        parentCode={
          detailParentTask
            ? taskCodeFor(taskCodes, detailParentTask, shortProjectKey)
            : undefined
        }
        members={tasks.members}
        membersById={tasks.membersById}
        updateTask={tasks.updateTask}
        onClose={() => setDetailTaskId(null)}
        error={tasks.updateError}
      />
      <TaskDragOverlay
        activeTask={activeTask}
        shortProjectKey={shortProjectKey}
        codes={taskCodes}
        collapsedTasks={collapsedTasks}
        childrenByParent={taskGroups.children}
      />
    </DragDropProvider>
  );
}
