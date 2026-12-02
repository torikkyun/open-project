import { Fragment } from "react";
import { GripVertical, Plus } from "lucide-react";

import type { ProjectTasksState } from "../../hooks/use-project-tasks";
import { ProjectTaskTable } from "../task-table";
import { SortableTimelineRow } from "./sortable-timeline-row";
import type { TimelineTableState } from "../../hooks/use-timeline-table";
import type { Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";
import { TableCell, TableRow } from "@/components/ui/table";
import type { groupTasks } from "../../utils/task";
import { isHiddenChild, isOrphanTask } from "../../utils/task-view";

export function TimelineList({
  taskData,
  table,
  dragRevision,
  headerRows,
  columns,
  visibleTasks,
  taskGroups,
  activeTask,
  canReorder,
  hiddenChildId,
  newTaskRow,
  startTaskBetween,
}: {
  taskData: ProjectTasksState;
  table: TimelineTableState["table"];
  dragRevision: number;
  headerRows: TimelineTableState["headerRows"];
  columns: TimelineTableState["columns"];
  visibleTasks: Task[];
  taskGroups: ReturnType<typeof groupTasks>;
  activeTask: Task | null;
  canReorder: boolean;
  hiddenChildId: UUID | null;
  newTaskRow: React.ReactNode;
  startTaskBetween: (task: Task, nextTask?: Task) => void;
}) {
  return (
            <div className="sticky left-0 z-30 w-56 shrink-0 border-r bg-background sm:w-80">
              <ProjectTaskTable
                containerClassName="min-w-0 overflow-visible"
                className="min-w-0"
                headerClassName="h-task-row-head"
                headerRows={headerRows}
                bodyKey={dragRevision}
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
                    {taskData.newTask?.displayBeforeTaskId === row.original.id &&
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
                      hiddenChild={isHiddenChild(
                        row.original,
                        hiddenChildId,
                      )}
                      disabled={
                        !canReorder ||
                        taskData.reorderPending ||
                        taskData.newTask !== null ||
                        taskData.quickCreateOpen ||
                        isOrphanTask(row.original, taskGroups.byId)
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
                                    taskData.quickCreateOpen ||
                                    isOrphanTask(row.original, taskGroups.byId)
                                  }
                                  aria-label={`Di chuyển ${row.original.title}`}
                                  className="flex size-4 touch-none cursor-grab items-center justify-center rounded text-muted-foreground/30 transition-colors hover:text-foreground group-hover/task-row:text-muted-foreground active:cursor-grabbing disabled:cursor-default"
                                >
                                  <GripVertical className="size-4" />
                                </button>
                                <table.FlexRender cell={cell} />
                                {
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
                                }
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
                  (!taskData.newTask.displayBeforeTaskId ||
                    !visibleTasks.some(
                      (task) =>
                        task.id === taskData.newTask?.displayBeforeTaskId,
                    )) &&
                  newTaskRow}
              </ProjectTaskTable>
            </div>
  );
}
