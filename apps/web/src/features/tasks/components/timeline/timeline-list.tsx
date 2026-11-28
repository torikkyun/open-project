import { Fragment } from "react";
import { GripVertical, Plus } from "lucide-react";

import type { ProjectTasksState } from "../../hooks/use-project-tasks";
import { ProjectTaskTable } from "../task-table";
import { SortableTimelineRow } from "./sortable-timeline-row";
import type { TimelineTableState } from "../../hooks/use-timeline-table";
import type { Task } from "@/api/types/tasks";
import type { RefObject } from "react";
import { TableCell, TableRow } from "@/components/ui/table";
import type { groupTasks } from "../../utils/task";

export function TimelineList({
  leftColumnRef,
  taskData,
  table,
  tableOrderKey,
  dragRevision,
  headerRows,
  columns,
  visibleTasks,
  taskGroups,
  activeTask,
  canReorder,
  childrenHidden,
  newTaskRow,
  startTaskBetween,
}: {
  leftColumnRef: RefObject<HTMLDivElement | null>;
  taskData: ProjectTasksState;
  table: TimelineTableState["table"];
  tableOrderKey: string;
  dragRevision: number;
  headerRows: TimelineTableState["headerRows"];
  columns: TimelineTableState["columns"];
  visibleTasks: Task[];
  taskGroups: ReturnType<typeof groupTasks>;
  activeTask: Task | null;
  canReorder: boolean;
  childrenHidden: boolean;
  newTaskRow: React.ReactNode;
  startTaskBetween: (task: Task, nextTask?: Task) => void;
}) {
  return (
            <div
              ref={leftColumnRef}
              className="flex min-h-0 shrink-0 flex-col"
              style={{ width: "min(52rem, 58%)" }}
            >
              <ProjectTaskTable
                containerClassName="min-h-0 min-w-0 max-w-full flex-1 overflow-auto"
                className="min-w-[900px]"
                headerRows={headerRows}
                bodyKey={`${tableOrderKey}-${dragRevision}`}
                emptyState={
                  !visibleTasks.length && !taskData.newTask ? (
                    <TableRow>
                      <TableCell
                        colSpan={columns.length}
                        className="h-16 text-center"
                      >
                        Không có công việc phù hợp.
                      </TableCell>
                    </TableRow>
                  ) : null
                }
              >
                {table.getRowModel().rows.map((row) => (
                  <Fragment key={row.id}>
                    {taskData.newTask?.insertBeforeTaskId === row.original.id &&
                      newTaskRow}
                    <SortableTimelineRow
                      task={row.original}
                      index={
                        row.original.parent_task_id
                          ? (taskGroups.children
                              .get(row.original.parent_task_id)
                              ?.findIndex(
                                (task) => task.id === row.original.id,
                              ) ?? -1)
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
                        taskData.reorderPending ||
                        taskData.newTask !== null ||
                        taskData.quickCreateOpen
                      }
                    >
                      {(handleRef) =>
                        row.getAllCells().map((cell) => (
                          <TableCell
                            key={cell.id}
                            className={
                              cell.column.id === "select"
                                ? "relative"
                                : undefined
                            }
                          >
                            {cell.column.id === "select" ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  ref={handleRef}
                                  type="button"
                                  disabled={
                                    !canReorder ||
                                    taskData.reorderPending ||
                                    taskData.newTask !== null ||
                                    taskData.quickCreateOpen
                                  }
                                  aria-label={`Di chuyển ${row.original.title}`}
                                  className="flex size-4 touch-none cursor-grab items-center justify-center rounded text-muted-foreground/30 transition-colors hover:text-foreground group-hover/task-row:text-muted-foreground active:cursor-grabbing disabled:cursor-default"
                                >
                                  <GripVertical className="size-4" />
                                </button>
                                <table.FlexRender cell={cell} />
                                {row.index < visibleTasks.length - 1 && (
                                  <button
                                    type="button"
                                    disabled={
                                      taskData.newTask !== null ||
                                      taskData.quickCreateOpen
                                    }
                                    aria-label={`Thêm công việc sau ${row.original.title}`}
                                    title="Thêm công việc"
                                    onClick={() =>
                                      startTaskBetween(
                                        row.original,
                                        visibleTasks[row.index + 1],
                                      )
                                    }
                                    className="absolute bottom-0 left-1/2 z-10 flex size-5 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded-full border bg-background text-muted-foreground opacity-0 shadow-sm transition hover:bg-accent hover:text-foreground focus-visible:opacity-100 disabled:hidden group-hover/task-row:opacity-100"
                                  >
                                    <Plus className="size-3" />
                                  </button>
                                )}
                              </div>
                            ) : (
                              <table.FlexRender cell={cell} />
                            )}
                          </TableCell>
                        ))
                      }
                    </SortableTimelineRow>
                  </Fragment>
                ))}
                {taskData.newTask &&
                  (!taskData.newTask.insertBeforeTaskId ||
                    !visibleTasks.some(
                      (task) =>
                        task.id === taskData.newTask?.insertBeforeTaskId,
                    )) &&
                  newTaskRow}
              </ProjectTaskTable>
            </div>
  );
}
