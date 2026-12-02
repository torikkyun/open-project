import { cn } from "cn";
import { useId, useState } from "react";
import { Check } from "lucide-react";
import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import type { TaskPriority, UUID } from "@/api/types/common";
import type { User } from "@/api/types/users";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/common/user-avatar";
import { DatePickerField } from "@/components/common/date-picker-field";
import { TaskPriorityIcon } from "@/components/common/task-priority-icon";
import { TaskStatusIcon } from "@/components/common/task-status-icon";
import {
  SelectField,
  type SelectOption,
} from "@/components/common/select-field";
import { priorities } from "@/constants/task-priorities";
import { dateInputValue, dateValue } from "../utils/task-dates";

function priorityLabel(priority: TaskPriority) {
  return priorities.find((item) => item.value === priority)?.label ?? "";
}

export function TaskStatusMenu({
  status,
  statuses,
  title,
  onChange,
}: {
  status: UUID;
  statuses: ProjectStatus[];
  title: string;
  onChange: (status: UUID) => void;
}) {
  const active = statuses.find((item) => item.id === status);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="shrink-0"
            aria-label={`Trạng thái ${title}`}
            title={active?.name ?? "Trạng thái"}
          />
        }
      >
        {active ? (
          <TaskStatusIcon status={active} />
        ) : (
          <span
            className="size-3 rounded-full bg-muted-foreground/40"
            aria-hidden="true"
          />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Trạng thái</DropdownMenuLabel>
          {statuses.map((item) => (
            <DropdownMenuItem key={item.id} onClick={() => onChange(item.id)}>
              <TaskStatusIcon status={item} />
              {item.name}
              {status === item.id && (
                <Check className="ml-auto" aria-hidden="true" />
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function TaskPriorityMenu({
  priority,
  title,
  onChange,
}: {
  priority: TaskPriority;
  title: string;
  onChange: (priority: TaskPriority) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="max-w-28 justify-start gap-1 px-1.5"
            aria-label={`Độ ưu tiên ${title}`}
            title={priorityLabel(priority)}
          />
        }
      >
        <TaskPriorityIcon priority={priority} className="size-4" />
        <span className="truncate">{priorityLabel(priority)}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Độ ưu tiên</DropdownMenuLabel>
          {priorities.map((item) => (
            <DropdownMenuItem
              key={item.value}
              onClick={() => onChange(item.value)}
            >
              <TaskPriorityIcon priority={item.value} />
              {item.label}
              {priority === item.value && (
                <Check className="ml-auto" aria-hidden="true" />
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function TaskAssigneeCell({
  task,
  members,
  onChange,
}: {
  task: Task;
  members: User[];
  onChange: (assigneeId: UUID | null) => void;
}) {
  const options: SelectOption[] = members.map((member) => ({
    value: member.id,
    label: member.full_name,
    icon: <UserAvatar user={member} />,
  }));

  return (
    <SelectField
      options={options}
      value={task.assignee_id ?? null}
      onValueChange={(assigneeId) => onChange(assigneeId as UUID | null)}
      label={`Người thực hiện ${task.title}`}
      placeholder="Chưa phân công"
      searchable
      searchLabel="Tìm thành viên"
      clearable
      clearLabel="Bỏ phân công"
      size="sm"
      variant="ghost"
      className="w-44"
    />
  );
}

export function TaskDueDateCell({
  task,
  statuses,
  parentDueAt,
  onChange,
}: {
  task: Task;
  statuses: ProjectStatus[];
  parentDueAt: string | null;
  onChange: (dueAt: string | null) => Promise<Task>;
}) {
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const errorId = useId();
  const value = dateInputValue(task.due_at);
  const today = new Date().toISOString().slice(0, 10);
  const category = statuses.find(
    (status) => status.id === task.status_id,
  )?.category;
  const overdue =
    Boolean(value) &&
    value < today &&
    category !== "completed" &&
    category !== "canceled";

  return (
    <div>
    <DatePickerField
      key={revision}
      value={value || null}
      onChange={(next) => {
        setError("");
        void onChange(next ? dateValue(next) : null).catch((reason: unknown) => {
          setError(reason instanceof Error ? reason.message : "Không thể lưu hạn chót.");
          setRevision((current) => current + 1);
        });
      }}
      label={`Hạn chót ${task.title}`}
      max={parentDueAt ? dateInputValue(parentDueAt) : undefined}
      size="sm"
      variant="ghost"
      clearable
      className="w-36"
      inputClassName={cn(overdue && "text-warning")}
      quietEmpty
      hasError={Boolean(error)}
      errorDescriptionId={error ? errorId : undefined}
    />
    {error && <span id={errorId} className="block w-36 text-xs whitespace-normal text-destructive" role="alert">{error}</span>}
    </div>
  );
}
