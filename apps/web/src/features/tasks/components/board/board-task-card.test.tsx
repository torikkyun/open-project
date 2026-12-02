import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import type { Task } from "@/api/types/tasks";
import { BoardTaskCard } from "./board-task-card";

test("board card shows the same padded date and priority as the list", () => {
  const task = {
    title: "Việc thử",
    priority: "high",
    due_at: "2026-12-02T12:00:00Z",
    status_id: "todo",
    parent_task_id: null,
  } as Task;
  render(<BoardTaskCard task={task} code="DNO-1-2" parent={null} childCount={0}
    incompleteChildren={0} assignee={undefined} statuses={[]} onOpen={vi.fn()}
    onStatusChange={vi.fn()} onDragStart={vi.fn()} onDrop={vi.fn()} />);
  expect(screen.getByText("02/12/2026")).toBeTruthy();
  expect(screen.getByText("Cao")).toBeTruthy();
  expect(screen.getByText("DNO-1-2").className).toContain("whitespace-nowrap");
});

test("choosing a status does not open the card detail", async () => {
  const task = { title: "Việc thử", priority: "none", status_id: "todo", parent_task_id: null } as Task;
  const onOpen = vi.fn();
  const onStatusChange = vi.fn();
  const statuses = [
    { id: "todo", project_id: "p", key: "todo", name: "Cần làm", color: "#888888", category: "unstarted" as const, position: 0, created_at: "" },
    { id: "doing", project_id: "p", key: "doing", name: "Đang làm", color: "#888888", category: "started" as const, position: 1, created_at: "" },
  ];
  render(<BoardTaskCard task={task} code="DNO-1" parent={null} childCount={0}
    incompleteChildren={0} assignee={undefined} statuses={statuses} onOpen={onOpen}
    onStatusChange={onStatusChange} onDragStart={vi.fn()} onDrop={vi.fn()} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Trạng thái Việc thử" }));
  await user.click(screen.getByRole("menuitem", { name: "Đang làm" }));
  expect(onStatusChange).toHaveBeenCalledWith("doing");
  expect(onOpen).not.toHaveBeenCalled();
});
