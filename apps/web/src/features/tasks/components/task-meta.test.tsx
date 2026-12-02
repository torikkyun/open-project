import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import type { Task } from "@/api/types/tasks";
import { TaskDueDateCell } from "./task-meta";

test("a rejected date update is reported beside the field and retains the old value", async () => {
  const task = { id: "a", title: "Việc", due_at: "2026-12-05", status_id: "todo" } as Task;
  const update = vi.fn().mockRejectedValue(new Error("Ngày vượt hạn của công việc cha"));
  render(<TaskDueDateCell task={task} statuses={[]} parentDueAt={null} onChange={update} />);
  const user = userEvent.setup();
  const input = screen.getByRole("textbox", { name: "Hạn chót Việc" });
  await user.clear(input);
  await user.type(input, "06/12/2026{Enter}");
  await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Ngày vượt hạn"));
  expect((screen.getByRole("textbox", { name: "Hạn chót Việc" }) as HTMLInputElement).value).toBe("05/12/2026");
  expect(screen.getByRole("textbox", { name: "Hạn chót Việc" }).getAttribute("aria-invalid")).toBe("true");
});
