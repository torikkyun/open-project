import { cn } from "cn";
import type { CSSProperties } from "react";
import {
  Check,
  Flame,
  Minus,
  SignalHigh,
  SignalLow,
  SignalMedium,
  type LucideIcon,
} from "lucide-react";
import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import type { TaskPriority, UUID } from "@/api/types/common";
import type { User } from "@/api/types/users";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InputGroupAddon } from "@/components/ui/input-group";
import { UserAvatar } from "@/components/common/user-avatar";
import { priorities } from "@/constants/task-priorities";
import { dateInputValue, dateValue } from "../utils/task-dates";

const priorityMeta: Record<
  TaskPriority,
  { icon: LucideIcon; className: string }
> = {
  none: { icon: Minus, className: "text-muted-foreground" },
  low: { icon: SignalLow, className: "text-muted-foreground" },
  medium: { icon: SignalMedium, className: "text-foreground/70" },
  high: { icon: SignalHigh, className: "text-warning" },
  highest: { icon: Flame, className: "text-destructive" },
};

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
        <span
          className="size-3 rounded-full bg-(--status-color)"
          style={{ "--status-color": active?.color } as CSSProperties}
          aria-hidden="true"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Trạng thái</DropdownMenuLabel>
          {statuses.map((item) => (
              <DropdownMenuItem
                key={item.id}
                onClick={() => onChange(item.id)}
              >
                <span
                  className="size-3 rounded-full bg-(--status-color)"
                  style={{ "--status-color": item.color } as CSSProperties}
                  aria-hidden="true"
                />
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
  const active = priorityMeta[priority];
  const ActiveIcon = active.icon;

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
        <ActiveIcon
          data-icon="inline-start"
          className={cn("shrink-0", active.className)}
          aria-hidden="true"
        />
        <span className="truncate">{priorityLabel(priority)}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Độ ưu tiên</DropdownMenuLabel>
          {priorities.map((item) => {
            const meta = priorityMeta[item.value];
            const Icon = meta.icon;
            return (
              <DropdownMenuItem
                key={item.value}
                onClick={() => onChange(item.value)}
              >
                <Icon className={meta.className} aria-hidden="true" />
                {item.label}
                {priority === item.value && (
                  <Check className="ml-auto" aria-hidden="true" />
                )}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function TaskAssigneeCell({
  task,
  members,
  membersById,
  memberItems,
  onChange,
}: {
  task: Task;
  members: User[];
  membersById: Map<UUID, User>;
  memberItems: string[];
  onChange: (assigneeId: UUID | null) => void;
}) {
  return (
    <Combobox
      items={memberItems}
      value={task.assignee_id ?? ""}
      itemToStringLabel={(id) =>
        membersById.get(id)?.full_name ?? "Chưa phân công"
      }
      autoHighlight
      onValueChange={(assigneeId) => onChange(assigneeId || null)}
    >
      <ComboboxInput
        aria-label={`Người thực hiện ${task.title}`}
        placeholder="Chưa phân công"
        className="w-44 border-transparent bg-transparent hover:border-input"
        showClear
      >
        <InputGroupAddon align="inline-start">
          <UserAvatar
            user={task.assignee_id ? membersById.get(task.assignee_id) : null}
          />
        </InputGroupAddon>
      </ComboboxInput>
      <ComboboxContent>
        <ComboboxEmpty>Không tìm thấy người phù hợp.</ComboboxEmpty>
        <ComboboxList>
          <ComboboxItem value="">Chưa phân công</ComboboxItem>
          {members.map((member) => (
            <ComboboxItem key={member.id} value={member.id}>
              <UserAvatar user={member} />
              {member.full_name}
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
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
  onChange: (dueAt: string | null) => void;
}) {
  const value = dateInputValue(task.due_at);
  const today = new Date().toISOString().slice(0, 10);
  const category = statuses.find((status) => status.id === task.status_id)?.category;
  const overdue = Boolean(value) && value < today && category !== "completed" && category !== "canceled";

  return (
    <Input
      type="date"
      value={value}
      max={parentDueAt ? dateInputValue(parentDueAt) : undefined}
      aria-label={`Hạn chót ${task.title}`}
      title={overdue ? "Đã quá hạn" : undefined}
      className={cn(
        "h-8 w-32 border-transparent bg-transparent px-1.5 text-xs hover:border-input focus-visible:border-ring",
        overdue && "text-warning",
      )}
      onChange={(event) => onChange(dateValue(event.target.value))}
    />
  );
}
