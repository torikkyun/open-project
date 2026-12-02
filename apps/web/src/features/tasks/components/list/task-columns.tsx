import { type RefObject } from "react";
import { cn } from "cn";
import { ChevronRight, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { TaskKeyButton } from "../task-key-button";
import {
  TaskAssigneeCell,
  TaskDueDateCell,
  TaskPriorityMenu,
  TaskStatusMenu,
} from "../task-meta";
import type { TaskListContext } from "../task-list-types";
import { TaskTitleInput } from "../task-title-input";
import { columnHelper } from "../task-table-features";
import { taskCodeFor } from "@/utils/task-code";
import { isOrphanTask } from "../../utils/task-view";
import { TaskSelection } from "../task-selection";

export function createTaskColumns(ctxRef: RefObject<TaskListContext>) {
  return columnHelper.columns([
        columnHelper.display({
          id: "drag",
          header: () => <span className="sr-only">Di chuyển</span>,
          cell: () => null,
        }),
        columnHelper.display({
          id: "select",
          header: () => <TaskSelection ctxRef={ctxRef} />,
          cell: ({ row }) => <TaskSelection ctxRef={ctxRef} task={row.original} />,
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
            const isRoot = task.parent_task_id === null;
            // Con của cha đã lưu trữ hiện như hàng đầu cấp (A4).
            const depth = isRoot || isOrphanTask(task, c.byId) ? 0 : 1;
            const hasChildren = (c.children.get(task.id)?.length ?? 0) > 0;
            const isCollapsed =
              c.childrenHidden || Boolean(c.collapsedTasks[task.id]);
            return (
              <div className="flex min-w-0 items-center gap-1.5">
                {depth ? (
                  <span className="ml-6 size-6 shrink-0" />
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
                  <span className="size-6 shrink-0" />
                )}
                <TaskStatusMenu
                  status={task.status_id}
                  statuses={c.statuses}
                  title={task.title}
                  onChange={(status_id) => c.updateTask(task.id, { status_id })}
                />
                <TaskKeyButton
                  label={taskCodeFor(
                    c.taskCodes,
                    task,
                    c.shortProjectKey,
                  )}
                  onOpen={() => c.openTaskDetail(task.id)}
                  className="min-w-14 text-left"
                />
                <TaskTitleInput task={task} updateTask={c.updateTask} />
                {isRoot && (
                  <span className="opacity-0 transition-opacity group-hover/task-row:opacity-100 focus-within:opacity-100 motion-reduce:transition-none">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={c.newTask !== null || c.quickCreateOpen}
                    aria-label={`Tạo công việc con cho ${task.title}`}
                    title="Tạo công việc con"
                    className="shrink-0"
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
                  </span>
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
                  c.updateTaskAsync(row.original.id, { due_at: dueAt })
                }
              />
            );
          },
        }),
  ]);
}
