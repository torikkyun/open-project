import { type RefObject } from "react";
import { cn } from "cn";
import { ChevronRight, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { TaskSelection } from "../task-selection";

import { TaskKeyButton } from "../task-key-button";
import { TaskTitleInput } from "../task-title-input";
import type { TaskListContext } from "../task-list-types";
import { columnHelper } from "../task-table-features";
import { taskCodeFor } from "@/utils/task-code";
import { isOrphanTask } from "../../utils/task-view";

export function createTimelineColumns(ctxRef: RefObject<TaskListContext>) {
  return columnHelper.columns([
    columnHelper.display({
      id: "select",
      header: () => {
        return (
          <div className="flex items-center gap-1.5">
            <span className="size-4" />
            <TaskSelection ctxRef={ctxRef} />
          </div>
        );
      },
      cell: ({ row }) => {
        return <TaskSelection ctxRef={ctxRef} task={row.original} />;
      },
    }),
    columnHelper.display({
      id: "work",
      header: () => {
        const c = ctxRef.current;
        const allCollapsed = c.allTasksCollapsed;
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
              aria-expanded={!allCollapsed}
              disabled={!c.parentTaskIds.length || c.childrenHidden}
              onClick={c.toggleAllTasks}
            >
              <ChevronRight className={cn(allCollapsed ? "" : "rotate-90")} />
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
          c.hiddenChildId === task.id || Boolean(c.collapsedTasks[task.id]);
        return (
          <div className="flex min-w-0 items-center gap-1.5">
            {depth ? (
              <span className="ml-4 size-5 shrink-0" />
            ) : hasChildren ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`${isCollapsed ? "Mở rộng" : "Thu gọn"} công việc con của ${task.title}`}
                aria-expanded={!isCollapsed}
                disabled={c.childrenHidden}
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
            <TaskKeyButton
              label={taskCodeFor(c.taskCodes, task, c.shortProjectKey)}
              onOpen={() => c.openTaskDetail(task.id)}
            />
            <TaskTitleInput task={task} updateTask={c.updateTask} />
            {isRoot && (
              <span className="opacity-0 transition-opacity group-hover/task-row:opacity-100 focus-within:opacity-100 motion-reduce:transition-none">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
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
  ]);
}
