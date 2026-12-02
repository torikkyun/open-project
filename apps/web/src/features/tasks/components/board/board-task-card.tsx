import type { DragEvent } from "react";
import { TriangleAlert } from "lucide-react";
import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";
import type { User } from "@/api/types/users";
import { UserAvatar } from "@/components/common/user-avatar";
import { TaskStatusMenu } from "../task-meta";
import { TaskPriorityIcon } from "@/components/common/task-priority-icon";
import { priorities } from "@/constants/task-priorities";
import { formatDateShort } from "@/utils/date-format";
import { dateInputValue } from "../../utils/task-dates";

export function BoardTaskCard({
  task,
  code,
  parent,
  childCount,
  incompleteChildren,
  assignee,
  statuses,
  onOpen,
  onStatusChange,
  onDragStart,
  onDrop,
}: {
  task: Task;
  code: string;
  parent: { code: string; title: string } | null;
  childCount: number;
  incompleteChildren: number;
  assignee: User | undefined;
  statuses: ProjectStatus[];
  onOpen: () => void;
  onStatusChange: (statusId: UUID) => void;
  onDragStart: (event: DragEvent<HTMLDivElement>) => void;
  onDrop: (event: DragEvent<HTMLDivElement>) => void;
}) {
  const completed =
    statuses.find((status) => status.id === task.status_id)?.category ===
    "completed";
  const showWarning = parent === null && completed && incompleteChildren > 0;

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDrop={onDrop}
      onClick={(event) => {
        if (!event.currentTarget.contains(event.target as Node)) return;
        if ((event.target as HTMLElement).closest("button, a, input")) return;
        onOpen();
      }}
      className="cursor-grab gap-2 rounded-xl bg-background py-2 text-sm text-card-foreground shadow-card ring-1 ring-border/60 transition duration-150 ease-out hover:-translate-y-px hover:shadow-lift active:cursor-grabbing motion-reduce:transform-none motion-reduce:transition-none data-[subtask=true]:ml-5 data-[subtask=true]:ring-border"
      data-subtask={task.parent_task_id ? "true" : "false"}
    >
      <div className="flex flex-col gap-1.5 px-2.5">
        <div className="flex items-center justify-between gap-2 text-meta text-muted-foreground">
          <span className="shrink-0 font-mono whitespace-nowrap">{code}</span>
          {parent ? (
            <span className="truncate">
              Con của {parent.code} · {parent.title}
            </span>
          ) : childCount > 0 ? (
            <span className="shrink-0 tabular-nums">{childCount} việc con</span>
          ) : null}
        </div>
        <div className="flex items-start justify-between gap-1">
          <h3 className="line-clamp-2 min-w-0 text-sm font-medium">
            {task.title}
          </h3>
          <TaskStatusMenu
            status={task.status_id}
            statuses={statuses}
            title={task.title}
            onChange={onStatusChange}
          />
        </div>
        {showWarning ? (
          <p className="flex items-center gap-1 text-meta text-warning">
            <TriangleAlert className="size-3 shrink-0" aria-hidden="true" />
            {incompleteChildren} việc con chưa xong
          </p>
        ) : null}
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1.5">
            {assignee ? <UserAvatar user={assignee} /> : null}
            <span className="truncate">
              {assignee?.full_name ?? "Chưa giao"}
            </span>
          </span>
          {task.due_at && (
            <span className="shrink-0 tabular-nums">
              {formatDateShort(dateInputValue(task.due_at))}
            </span>
          )}
        </div>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <TaskPriorityIcon priority={task.priority} />
          {priorities.find((item) => item.value === task.priority)?.label}
        </span>
      </div>
    </div>
  );
}
