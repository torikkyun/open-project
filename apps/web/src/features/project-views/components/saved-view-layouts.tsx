import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button as AgentButton } from "@ui-sdk/react/button";
import {
  Calendar,
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
} from "@ui-sdk/react/calendar";
import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  groupByStatus,
  hasReversedDates,
  localDate,
  shiftMonth,
  timelineRange,
} from "../utils/view-layout";
import type { ViewType } from "./view-type-control";

type Props = {
  tasks: Task[];
  statuses: ProjectStatus[];
  projectId: UUID;
  projectKey: string;
};

function TaskLink({
  task,
  projectId,
  projectKey,
}: Pick<Props, "projectId" | "projectKey"> & { task: Task }) {
  return (
    <AgentButton
      render={
        <Link
          to="/projects/$projectId/tasks/$taskId"
          params={{ projectId, taskId: task.id }}
        />
      }
      aria-label={`Mở ${projectKey}-${task.task_number}: ${task.title}`}
      className="block rounded-md px-2 py-2 text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="font-mono text-muted-foreground">
        {projectKey}-{task.task_number}
      </span>{" "}
      {task.title}
      {task.archived_at ? " (đã lưu trữ)" : ""}
    </AgentButton>
  );
}

function Board({ tasks, statuses, projectId, projectKey }: Props) {
  return (
    <div className="flex items-start gap-3 overflow-x-auto pb-2">
      {groupByStatus(tasks, statuses).map((group) => (
        <Card key={group.id} className="w-72 shrink-0 gap-3">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>{group.name}</CardTitle>
            <Badge variant="secondary">{group.tasks.length}</Badge>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            {group.tasks.length ? (
              group.tasks.map((task) => (
                <TaskLink
                  key={task.id}
                  task={task}
                  projectId={projectId}
                  projectKey={projectKey}
                />
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                Không có công việc.
              </p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function Timeline({ tasks, projectId, projectKey }: Props) {
  const [month, setMonth] = useState(
    () => localDate(new Date())?.slice(0, 7) ?? "",
  );
  const scheduled = tasks.flatMap((task) => {
    const range = timelineRange(task, month);
    return range ? [{ task, range }] : [];
  });
  const unscheduled = tasks.filter((task) => !task.start_at && !task.due_at);
  const reversed = tasks.filter(hasReversedDates);
  const monthLabel = new Date(`${month}-01T00:00:00Z`).toLocaleDateString(
    "vi-VN",
    {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    },
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <AgentButton
          className="min-h-10 rounded-md border px-3 text-sm hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setMonth(shiftMonth(month, -1))}
          aria-label="Tháng trước"
        >
          Trước
        </AgentButton>
        <h3 className="min-w-32 text-center font-medium">{monthLabel}</h3>
        <AgentButton
          className="min-h-10 rounded-md border px-3 text-sm hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setMonth(shiftMonth(month, 1))}
          aria-label="Tháng sau"
        >
          Sau
        </AgentButton>
      </div>
      <p className="text-sm text-muted-foreground">
        Thời gian hiển thị theo múi giờ trình duyệt.
      </p>
      {scheduled.length ? (
        <ul className="flex flex-col gap-2">
          {scheduled.map(({ task, range }) => (
            <li key={task.id} className="rounded-lg border p-3">
              <TaskLink
                task={task}
                projectId={projectId}
                projectKey={projectKey}
              />
              <p className="px-2 text-xs text-muted-foreground">
                {task.start_at
                  ? new Date(task.start_at).toLocaleDateString("vi-VN")
                  : "Chưa có ngày bắt đầu"}{" "}
                –{" "}
                {task.due_at
                  ? new Date(task.due_at).toLocaleDateString("vi-VN")
                  : "Chưa có hạn"}
              </p>
              <div
                aria-hidden="true"
                className="relative mt-2 h-2 rounded-full bg-muted"
              >
                <div
                  className="absolute h-full rounded-full bg-primary"
                  style={{ left: `${range.left}%`, width: `${range.width}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          Không có công việc trong tháng này.
        </p>
      )}
      {unscheduled.length > 0 && (
        <section>
          <h3 className="font-medium">Chưa có lịch</h3>
          {unscheduled.map((task) => (
            <TaskLink
              key={task.id}
              task={task}
              projectId={projectId}
              projectKey={projectKey}
            />
          ))}
        </section>
      )}
      {reversed.length > 0 && (
        <section>
          <h3 className="font-medium">Ngày bắt đầu sau hạn chót</h3>
          {reversed.map((task) => (
            <TaskLink
              key={task.id}
              task={task}
              projectId={projectId}
              projectKey={projectKey}
            />
          ))}
        </section>
      )}
    </div>
  );
}

export function SavedCalendar({
  tasks,
  projectId,
  projectKey,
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
            />
          ))}
        </section>
      )}
    </div>
  );
}

export function SavedViewLayout(
  props: Props & { type: Exclude<ViewType, "list"> },
) {
  if (props.type === "board") return <Board {...props} />;
  if (props.type === "timeline") return <Timeline {...props} />;
  return <SavedCalendar {...props} />;
}
