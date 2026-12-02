import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import type { Task } from "@/api/types/tasks";
import { QuickCreateFooter } from "./quick-create-footer";

test("quick creation opens, submits with Enter, and closes with Escape", async () => {
  const submit = vi.fn((event: React.FormEvent<HTMLFormElement>) => event.preventDefault());
  function Fixture() {
    const [open, setOpen] = useState(false);
    const [title, setTitle] = useState("");
    const tasks = {
      tasks: [{} as Task, {} as Task],
      quickCreateOpen: open,
      setQuickCreateOpen: setOpen,
      quickCreateTitle: title,
      setQuickCreateTitle: setTitle,
      createPending: false,
      newTask: null,
      refetch: vi.fn(),
    };
    return <QuickCreateFooter tasks={tasks} visibleCount={1} filtered onSubmit={submit} />;
  }
  render(<Fixture />);
  const user = userEvent.setup();
  expect(screen.getByText("1 / 2 công việc (đang lọc)")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Tạo công việc" }));
  const input = screen.getByRole("textbox", { name: "Tiêu đề công việc mới" });
  await user.type(input, "Việc mới{Enter}");
  expect(submit).toHaveBeenCalledOnce();
  await user.keyboard("{Escape}");
  expect(screen.getByRole("button", { name: "Tạo công việc" })).toBeTruthy();
});
