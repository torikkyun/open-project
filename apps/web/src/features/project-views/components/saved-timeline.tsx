import { TaskLink } from "./saved-task-link";
import { useState } from "react";

import { Button as AgentButton } from "@ui-sdk/react/button";

import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";


import { hasReversedDates, localDate, shiftMonth, timelineRange } from "../utils/view-layout";


type Props = {
  tasks: Task[];
  statuses: ProjectStatus[];
  projectId: UUID;
  projectKey: string;
  codes?: Map<UUID, string>;
};


export function Timeline({ tasks, projectId, projectKey, codes }: Props) {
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
                codes={codes}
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
              codes={codes}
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
              codes={codes}
            />
          ))}
        </section>
      )}
    </div>
  );
}

