import { TaskLink } from "./saved-task-link";
import { useMemo, useState } from "react";


import { Calendar, CalendarDay, CalendarGrid, CalendarHeading, CalendarNext, CalendarPrevious, CalendarWeekday, CalendarWeekdays, CalendarWeeks } from "@ui-sdk/react/calendar";
import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";


import { localDate } from "../utils/view-layout";


type Props = {
  tasks: Task[];
  statuses: ProjectStatus[];
  projectId: UUID;
  projectKey: string;
  codes?: Map<UUID, string>;
};


export function SavedCalendar({
  tasks,
  projectId,
  projectKey,
  codes,
}: Omit<Props, "statuses">) {
  const [selected, setSelected] = useState<string | null>(null);
  const byDate = useMemo(() => {
    const dates = new Map<string, Task[]>();
    for (const task of tasks) {
      const date = task.due_at && localDate(task.due_at);
      if (date) dates.set(date, [...(dates.get(date) ?? []), task]);
    }
    return dates;
  }, [tasks]);
  const undated = tasks.filter(
    (task) => !task.due_at || !localDate(task.due_at),
  );
  const selectedTasks = selected ? (byDate.get(selected) ?? []) : [];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Lịch theo hạn chót và múi giờ trình duyệt. Chọn ngày để xem công việc.
      </p>
      <Calendar
        aria-label="Lịch hạn chót"
        locale="vi-VN"
        weekStartsOn={1}
        value={selected}
        onValueChange={(value) =>
          setSelected(typeof value === "string" ? value : null)
        }
        className="w-full max-w-xl overflow-x-auto rounded-lg border p-3"
      >
        <div className="flex items-center justify-between gap-3">
          <CalendarPrevious
            aria-label="Tháng trước"
            className="min-h-10 rounded-md px-3 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
          >
            Trước
          </CalendarPrevious>
          <CalendarHeading className="font-medium" />
          <CalendarNext
            aria-label="Tháng sau"
            className="min-h-10 rounded-md px-3 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
          >
            Sau
          </CalendarNext>
        </div>
        <CalendarGrid className="mt-2 w-full min-w-80 table-fixed">
          <CalendarWeekdays>
            {(index) => (
              <CalendarWeekday
                index={index}
                className="p-1 text-center text-sm text-muted-foreground"
              />
            )}
          </CalendarWeekdays>
          <CalendarWeeks>
            {(cell) => {
              const count = byDate.get(cell.date)?.length ?? 0;
              const dateLabel = new Date(
                `${cell.date}T12:00:00Z`,
              ).toLocaleDateString("vi-VN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              });
              return (
                <CalendarDay
                  value={cell.date}
                  aria-label={`${dateLabel}${count ? `, ${count} công việc` : ""}`}
                  className="h-14 rounded-md text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-[outside]:text-muted-foreground data-[selected]:bg-primary data-[selected]:text-primary-foreground"
                >
                  {(state) => (
                    <span className="flex flex-col items-center">
                      <span>{state.label}</span>
                      {count > 0 && (
                        <span className="text-xs">{count} việc</span>
                      )}
                    </span>
                  )}
                </CalendarDay>
              );
            }}
          </CalendarWeeks>
        </CalendarGrid>
      </Calendar>
      {selected && (
        <section aria-label={`Công việc hạn ${selected}`}>
          <h3 className="font-medium">Hạn ngày {selected}</h3>
          {selectedTasks.length ? (
            selectedTasks.map((task) => (
              <TaskLink
                key={task.id}
                task={task}
                projectId={projectId}
                projectKey={projectKey}
                codes={codes}
              />
            ))
          ) : (
            <p className="text-sm text-muted-foreground">Không có công việc.</p>
          )}
        </section>
      )}
      {undated.length > 0 && (
        <section>
          <h3 className="font-medium">Không có hạn chót</h3>
          {undated.map((task) => (
            <TaskLink
              key={task.id}
              task={task}
              projectId={projectId}
              projectKey={projectKey}
              codes={codes}
            />
          ))}
        </section>
      )}
    </div>
  );
}

