import { cn } from "cn";

import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import { barClass, barForTask, dateText, taskDateSpan } from "./timeline-scale";

// Thanh công việc trên lưới ngày. Công việc chỉ có một mốc ngày hiện thành
// milestone một ngày kèm marker kim cương để vẫn thấy được ở zoom Quý (7px/ngày).
export function TimelineBar({
  task,
  first,
  end,
  dayWidth,
  category,
  onOpen,
}: {
  task: Task;
  first: Date;
  end: Date;
  dayWidth: number;
  category: ProjectStatus["category"] | undefined;
  onOpen: () => void;
}) {
  const span = taskDateSpan(task);
  const bar = span ? barForTask(span, first, end, dayWidth) : null;
  if (!span || !bar) return null;

  const labelInside = !bar.milestone && bar.width >= 200;
  const label = bar.milestone
    ? `${task.title}: ${dateText(span.start)}`
    : `${task.title}: ${dateText(span.start)} - ${dateText(span.end)}`;

  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        aria-label={label}
        title={label}
        className="absolute top-1/2 h-11 -translate-x-1/2 -translate-y-1/2 rounded focus-visible:outline-2 focus-visible:outline-ring"
        style={{ left: bar.left + bar.width / 2, width: Math.max(44, bar.width) }}
      >
        {bar.milestone ? (
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-1/2 left-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-xs shadow-card ring-1",
              barClass(category),
            )}
          />
        ) : (
          <span
            className={cn(
              "absolute top-1/2 left-1/2 flex h-6 -translate-x-1/2 -translate-y-1/2 items-center overflow-hidden rounded-md px-2 text-meta font-medium shadow-card ring-1",
              category === "started"
                ? "text-primary-foreground"
                : "text-foreground/75",
              barClass(category),
            )}
            style={{ width: bar.width }}
          >
            {labelInside ? (
              <span className="truncate">{task.title}</span>
            ) : null}
          </span>
        )}
      </button>
      {!labelInside ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 max-w-56 -translate-y-1/2 truncate text-meta text-foreground/65"
          style={{ left: bar.left + bar.width + 8 }}
        >
          {task.title}
        </span>
      ) : null}
    </>
  );
}
