import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import type { Task } from "@/api/types/tasks";
import { TimelineTrack } from "./timeline-track";
import { getTimelineDays, monthSegments } from "./timeline-scale";

function makeTask(
  overrides: Partial<Task> & Pick<Task, "id" | "title">,
): Task {
  return {
    project_id: "project-1",
    parent_task_id: null,
    task_number: 1,
    description: null,
    status_id: "status-1",
    status: "todo",
    priority: "none",
    start_at: null,
    due_at: null,
    assignee_id: null,
    reporter_id: "user-1",
    position: 1,
    created_by: "user-1",
    archived_at: null,
    labels: [],
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

function renderTrack(tasks: Task[]) {
  const timeline = getTimelineDays(tasks, "weeks");
  const dayWidth = 32;
  render(
    <TimelineTrack
      timeline={timeline}
      segments={monthSegments(timeline.days)}
      scale="weeks"
      dayWidth={dayWidth}
      timelineWidth={timeline.days.length * dayWidth}
      gridStyle={{}}
      rowGridStyle={{}}
      todayOffset={timeline.days.findIndex(
        (day) => day.getTime() === timeline.today.getTime(),
      )}
      displayedRows={tasks}
      statuses={[]}
      newTask={null}
      newTaskBarRow={null}
      onOpenTask={() => {}}
    />,
  );
}

test("tasks with only one date still get a timeline bar", () => {
  renderTrack([
    makeTask({ id: "due-only", title: "Việc chỉ hạn chót", due_at: "2027-06-15" }),
    makeTask({
      id: "start-only",
      title: "Việc chỉ ngày bắt đầu",
      start_at: "2027-06-20",
    }),
    makeTask({ id: "undated", title: "Việc không ngày" }),
  ]);

  expect(
    screen.getByRole("button", { name: /Việc chỉ hạn chót/ }),
  ).toBeTruthy();
  expect(
    screen.getByRole("button", { name: /Việc chỉ ngày bắt đầu/ }),
  ).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Việc không ngày/ })).toBeNull();
});

test("a task with two dates keeps its range bar", () => {
  renderTrack([
    makeTask({
      id: "range",
      title: "Việc có hai mốc",
      start_at: "2026-12-02",
      due_at: "2026-12-05",
    }),
  ]);

  expect(screen.getByRole("button", { name: /Việc có hai mốc/ })).toBeTruthy();
});

test("quarter milestone has a 44px target and opens its task", () => {
  const task = makeTask({ id: "due-only", title: "Việc có hạn", due_at: "2027-06-15" });
  const timeline = getTimelineDays([task], "quarters");
  const onOpenTask = vi.fn();
  render(
    <TimelineTrack
      timeline={timeline}
      segments={[]}
      scale="quarters"
      dayWidth={7}
      timelineWidth={timeline.days.length * 7}
      gridStyle={{}}
      rowGridStyle={{}}
      todayOffset={-1}
      displayedRows={[task]}
      statuses={[]}
      newTask={null}
      newTaskBarRow={null}
      onOpenTask={onOpenTask}
    />,
  );
  const button = screen.getByRole("button", { name: /Việc có hạn/ });
  expect(button.style.width).toBe("44px");
  button.click();
  expect(onOpenTask).toHaveBeenCalledWith("due-only");
});
