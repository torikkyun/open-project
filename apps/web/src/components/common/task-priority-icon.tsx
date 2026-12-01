import { cn } from "cn";
import type { TaskPriority } from "@/api/types/common";
import { priorities } from "@/constants/task-priorities";

export function TaskPriorityIcon({
  priority,
  className,
}: {
  priority: TaskPriority;
  className?: string;
}) {
  const meta = priorities.find((item) => item.value === priority);
  if (!meta) return null;
  const Icon = meta.icon;
  return (
    <Icon
      className={cn("size-4 shrink-0", meta.iconClassName, className)}
      aria-hidden="true"
    />
  );
}
