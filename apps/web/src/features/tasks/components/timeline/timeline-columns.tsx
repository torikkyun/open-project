import { type RefObject } from "react";
import { cn } from "cn";
import { ChevronRight, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

import { TaskKeyButton } from "../task-key-button";
import { TaskTitleInput } from "../task-title-input";
import type { TaskListContext } from "../task-list-types";
import { columnHelper } from "../task-table-features";
import { taskCodeFor } from "@/utils/task-code";

export function createTimelineColumns(ctxRef: RefObject<TaskListContext>) {
  return columnHelper.columns([
    columnHelper.display({
      id: "select",
      header: () => {
        const c = ctxRef.current;
        const selectedCount = c.allTasks.filter(
          (task) => c.rowSelection[task.id],
        ).length;
        return (
          <div className="flex items-center gap-1.5">
            <span className="size-4" />
            <Checkbox
              aria-label="Chọn tất cả công việc"
              checked={
                c.allTasks.length > 0 && selectedCount === c.allTasks.length
              }
              indeterminate={
                selectedCount > 0 && selectedCount < c.allTasks.length
              }
              onCheckedChange={(checked) => {
                c.setRowSelection((selected) => {
                  if (!checked) return {};
                  const next = { ...selected };
                  for (const task of c.allTasks) next[task.id] = true;
                  return next;
                });
              }}
            />
          </div>
        );
      },
      cell: ({ row }) => {
        const c = ctxRef.current;
        const task = row.original;
        return (
          <Checkbox
            aria-label={`Chọn ${task.title}`}
            checked={Boolean(c.rowSelection[task.id])}
            onCheckedChange={(checked) =>
              c.setRowSelection((selected) => {
                const next = { ...selected };
                if (checked) next[task.id] = true;
                else delete next[task.id];
                return next;
              })
            }
          />
        );
      },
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
              <ChevronRight className={cn(allCollapsed ? "" : "rotate-90")} />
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
              <span className="ml-4 size-5 shrink-0" />
            ) : hasChildren ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`${c.collapsedTasks[task.id] ? "Mở rộng" : "Thu gọn"} công việc con của ${task.title}`}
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
            {depth === 0 && (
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
