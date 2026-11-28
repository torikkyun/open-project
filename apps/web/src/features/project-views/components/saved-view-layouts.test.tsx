import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createAgent } from "@ui-sdk/react/agent";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import type { Task } from "@/api/types/tasks";
import { SavedCalendar } from "./saved-calendar";
import { SavedViewLayout } from "./saved-view-layout";
import { localDate } from "../utils/view-layout";
import { ViewTypeControl, type ViewType } from "./view-type-control";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, ...props }: React.ComponentProps<"a">) => (
    <a {...props} href="/task">
      {children}
    </a>
  ),
}));

const agent = createAgent();
const now = new Date();
const task: Task = {
  id: "task-1",
  task_number: 1,
  title: "Ra mắt",
  project_id: "project",
  status_id: "progress",
  status: "doing",
  priority: "none",
  parent_task_id: null,
  description: null,
  assignee_id: null,
  reporter_id: "user",
  created_by: "user",
  position: 0,
  labels: [],
  start_at: now.toISOString(),
  due_at: now.toISOString(),
  archived_at: null,
  created_at: now.toISOString(),
  updated_at: now.toISOString(),
};

function Selector() {
  const [type, setType] = useState<ViewType>("list");
  return (
    <>
      <ViewTypeControl value={type} onChange={setType} />
      <p>Đang xem: {type}</p>
    </>
  );
}

test("view type supports keyboard selection", async () => {
  const user = userEvent.setup();
  render(<Selector />);
  const group = screen.getByRole("radiogroup", { name: "Kiểu hiển thị" });
  const list = within(group).getByRole("radio", { name: "Danh sách" });
  list.focus();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("Đang xem: board")).toBeTruthy();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("Đang xem: timeline")).toBeTruthy();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByText("Đang xem: calendar")).toBeTruthy();
});

test("agent can find and select the view type", async () => {
  render(<Selector />);
  const entries = agent
    .snapshot()
    .filter((entry) => !entry.offPage && entry.component !== "more");
  for (const entry of entries)
    expect(
      entry.label,
      `${entry.component} ${entry.ref} has no name`,
    ).toBeTruthy();
  expect(entries.map((entry) => entry.label)).toContain("Kiểu hiển thị");
  const result = await agent.act({
    steps: [{ ref: "Kiểu hiển thị", action: "setValue", args: ["Bảng"] }],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(screen.getByText("Đang xem: board")).toBeTruthy();
});

test("calendar selects a date and shows its matching tasks", async () => {
  render(<SavedCalendar tasks={[task]} projectId="project" projectKey="OP" />);
  const entries = agent
    .snapshot()
    .filter((entry) => !entry.offPage && entry.component !== "more");
  for (const entry of entries)
    expect(
      entry.label,
      `${entry.component} ${entry.ref} has no name`,
    ).toBeTruthy();
  expect(entries.map((entry) => entry.label)).toContain("Lịch hạn chót");
  const date = localDate(now);
  expect(date).not.toBeNull();
  const result = await agent.act({
    steps: [{ ref: "Lịch hạn chót", action: "setValue", args: [date] }],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(screen.getByRole("link", { name: "Mở OP-1: Ra mắt" })).toBeTruthy();
});

test("calendar can select a day using the keyboard", async () => {
  const user = userEvent.setup();
  render(<SavedCalendar tasks={[task]} projectId="project" projectKey="OP" />);
  const date = localDate(now);
  const day = screen
    .getAllByRole("gridcell")
    .find((item) => item.dataset.value === date);
  expect(day).toBeDefined();
  expect(day?.getAttribute("aria-label")).toContain("1 công việc");
  day?.focus();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("link", { name: "Mở OP-1: Ra mắt" })).toBeTruthy();
});

test("board groups filtered tasks by project status and keeps unknown statuses visible", () => {
  render(
    <SavedViewLayout
      type="board"
      tasks={[
        task,
        { ...task, id: "task-2", task_number: 2, status_id: "other" },
      ]}
      statuses={[
        {
          id: "progress",
          project_id: "project",
          key: "doing",
          name: "Đang làm",
          color: "#000000",
          category: "started",
          position: 0,
          created_at: now.toISOString(),
        },
      ]}
      projectId="project"
      projectKey="OP"
    />,
  );
  expect(screen.getByText("Đang làm")).toBeTruthy();
  expect(screen.getByText("Trạng thái khác")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Mở OP-1: Ra mắt" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Mở OP-2: Ra mắt" })).toBeTruthy();
});

test("timeline keeps tasks with reversed dates visible", () => {
  render(
    <SavedViewLayout
      type="timeline"
      tasks={[
        {
          ...task,
          start_at: "2026-03-05T12:00:00Z",
          due_at: "2026-01-20T12:00:00Z",
        },
      ]}
      statuses={[]}
      projectId="project"
      projectKey="OP"
    />,
  );
  expect(screen.getByText("Ngày bắt đầu sau hạn chót")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Mở OP-1: Ra mắt" })).toBeTruthy();
});

test("timeline navigates months without hiding unscheduled tasks", async () => {
  const user = userEvent.setup();
  render(
    <SavedViewLayout
      type="timeline"
      tasks={[
        task,
        { ...task, id: "task-2", task_number: 2, start_at: null, due_at: null },
      ]}
      statuses={[]}
      projectId="project"
      projectKey="OP"
    />,
  );
  expect(screen.getByRole("link", { name: "Mở OP-1: Ra mắt" })).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Tháng sau" }));
  expect(screen.queryByRole("link", { name: "Mở OP-1: Ra mắt" })).toBeNull();
  expect(screen.getByRole("link", { name: "Mở OP-2: Ra mắt" })).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Tháng trước" }));
  expect(screen.getByRole("link", { name: "Mở OP-1: Ra mắt" })).toBeTruthy();
});
