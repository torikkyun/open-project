import { useState } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import type { Task } from "@/api/types/tasks";
import { TaskBulkActions } from "./task-bulk-actions";

const mutateAsync = vi.fn();
vi.mock("@/services/tasks.service", () => ({
  useBulkTasks: () => ({ mutateAsync, isPending: false }),
}));

function Harness() {
  const [selected, setSelected] = useState<Record<string, true>>({ a: true, b: true });
  const tasks = [
    { id: "a", title: "Cha", parent_task_id: null },
    { id: "b", title: "Con", parent_task_id: "a" },
  ] as Task[];
  return <TaskBulkActions projectId="p" tasks={tasks.filter((task) => selected[task.id])} statuses={[]} members={[]} setSelection={setSelected} />;
}

test("deleting a selected parent and child sends only the parent and clears selection", async () => {
  vi.spyOn(window, "confirm").mockReturnValueOnce(true);
  mutateAsync.mockResolvedValueOnce([{ id: "a", result: { status: "fulfilled" } }]);
  render(<Harness />);
  await userEvent.click(screen.getByRole("button", { name: "Xóa" }));
  await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith({ taskIds: ["a"], changes: undefined }));
  await waitFor(() => expect(screen.queryByText("2 công việc đã chọn")).toBeNull());
});

test("failed deletes retain selection and show the server error", async () => {
  vi.spyOn(window, "confirm").mockReturnValueOnce(true);
  mutateAsync.mockResolvedValueOnce([{ id: "a", result: { status: "rejected", reason: new Error("Không có quyền") } }]);
  render(<Harness />);
  await userEvent.click(screen.getByRole("button", { name: "Xóa" }));
  await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Không có quyền"));
  expect(screen.getByText("2 công việc đã chọn")).toBeTruthy();
});
