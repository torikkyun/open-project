import { type RefObject } from "react";
import { cn } from "cn";
import { ChevronRight, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox";

import { InputGroupAddon } from "@/components/ui/input-group";
import { UserAvatar } from "@/components/common/user-avatar";
import { priorities, priorityValues } from "@/constants/task-priorities";
import { TaskKeyButton } from "../task-key-button";
import { TaskTitleInput } from "../task-title-input";
import type { TaskListContext } from "../task-list-types";
import { columnHelper } from "../task-table-features";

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
              <div className="flex min-w-[24rem] max-w-[40rem] items-center gap-2">
                {depth ? (
                  <span className="ml-6 size-6 shrink-0" />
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
                  <span className="size-6 shrink-0" />
                )}
                <TaskKeyButton
                  label={`${c.shortProjectKey.toUpperCase()}-${task.task_number}`}
                  onOpen={() => c.openTaskDetail(task.id)}
                />
                <TaskTitleInput task={task} updateTask={c.updateTask} />
                {depth === 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={c.newTask !== null || c.quickCreateOpen}
                    aria-label={`Tạo công việc con cho ${task.title}`}
                    title="Tạo công việc con"
                    className="opacity-0 transition-opacity group-hover/task-row:opacity-100 focus-visible:opacity-100"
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
          id: "assignee",
          header: "Người thực hiện",
          cell: ({ row }) => {
            const c = ctxRef.current;
            const task = row.original;
            return (
              <Combobox
                items={c.memberItems}
                value={task.assignee_id ?? ""}
                itemToStringLabel={(id) =>
                  c.membersById.get(id)?.full_name ?? "Chưa phân công"
                }
                autoHighlight
                onValueChange={(assigneeId) =>
                  c.updateTask(task.id, {
                    assignee_id: assigneeId || null,
                  })
                }
              >
                <ComboboxInput
                  aria-label={`Người thực hiện ${task.title}`}
                  placeholder="Chưa phân công"
                  className="w-40"
                  showClear
                >
                  <InputGroupAddon align="inline-start">
                    <UserAvatar
                      user={
                        task.assignee_id
                          ? c.membersById.get(task.assignee_id)
                          : null
                      }
                    />
                  </InputGroupAddon>
                </ComboboxInput>
                <ComboboxContent>
                  <ComboboxEmpty>Không tìm thấy người phù hợp.</ComboboxEmpty>
                  <ComboboxList>
                    <ComboboxItem value="">Chưa phân công</ComboboxItem>
                    {c.members.map((member) => (
                      <ComboboxItem key={member.id} value={member.id}>
                        <UserAvatar user={member} />
                        {member.full_name}
                      </ComboboxItem>
                    ))}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            );
          },
        }),
        columnHelper.display({
          id: "priority",
          header: "Độ ưu tiên",
          cell: ({ row }) => {
            const c = ctxRef.current;
            return (
              <Combobox
                items={priorityValues}
                value={row.original.priority}
                itemToStringLabel={(value) =>
                  priorities.find((item) => item.value === value)?.label ?? ""
                }
                autoHighlight
                onValueChange={(priority) =>
                  priority && c.updateTask(row.original.id, { priority })
                }
              >
                <ComboboxInput
                  aria-label={`Độ ưu tiên ${row.original.title}`}
                  className="w-36"
                />
                <ComboboxContent>
                  <ComboboxEmpty>Không tìm thấy mức ưu tiên.</ComboboxEmpty>
                  <ComboboxList>
                    {priorities.map((item) => (
                      <ComboboxItem key={item.value} value={item.value}>
                        {item.label}
                      </ComboboxItem>
                    ))}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            );
          },
        }),
        columnHelper.display({
          id: "status",
          header: "Trạng thái",
          cell: ({ row }) => {
            const c = ctxRef.current;
            return (
              <Combobox
                items={c.statuses.map((item) => item.id)}
                value={row.original.status_id}
                itemToStringLabel={(value) =>
                  c.statuses.find((item) => item.id === value)?.name ?? ""
                }
                autoHighlight
                onValueChange={(status_id) =>
                  status_id && c.updateTask(row.original.id, { status_id })
                }
              >
                <ComboboxInput
                  aria-label={`Trạng thái ${row.original.title}`}
                  className="w-40"
                />
                <ComboboxContent>
                  <ComboboxEmpty>Không tìm thấy trạng thái.</ComboboxEmpty>
                  <ComboboxList>
                    {c.statuses.map((item) => (
                      <ComboboxItem key={item.id} value={item.id}>
                        {item.name}
                      </ComboboxItem>
                    ))}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            );
          },
        }),
  ]);
}
