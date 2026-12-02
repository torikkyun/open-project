import { cn } from "cn";

import type { Task } from "@/api/types/tasks";
import { barClass } from "./timeline-scale";

export function TimelineLegend({
  tasks,
  onOpenTask,
}: {
  tasks: Task[];
  onOpenTask: (id: Task["id"]) => void;
}) {
  const unscheduled = tasks.filter((task) => !task.start_at && !task.due_at);
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <span>Chú giải:</span>
      {([
        ["started", "Đang thực hiện"],
        ["completed", "Hoàn thành"],
        [undefined, "Trạng thái khác"],
      ] as const).map(([category, label]) => (
        <span key={label} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={cn("size-3 rounded-sm ring-1", barClass(category))} />
          {label}
        </span>
      ))}
      {unscheduled.length > 0 && (
        <details>
          <summary className="cursor-pointer">Chưa có lịch ({unscheduled.length})</summary>
          <ul className="flex max-h-32 flex-col overflow-auto">
            {unscheduled.map((task) => (
              <li key={task.id}>
                <button type="button" className="min-h-11 text-left underline" onClick={() => onOpenTask(task.id)}>
                  {task.title}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
