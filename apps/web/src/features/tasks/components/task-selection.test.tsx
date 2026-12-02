import { useRef, useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import type { TaskListContext } from "./task-list-types";
import { TaskSelection } from "./task-selection";

test("select all only changes visible rows and preserves hidden selection", async () => {
  const visibleTasks = [{ id: "visible", title: "Hiển thị" }];
  function Harness() {
    const [rowSelection, setRowSelection] = useState<Record<string, true>>({ hidden: true });
    const ref = useRef<TaskListContext>(null!);
    ref.current = { visibleTasks, rowSelection, setRowSelection } as TaskListContext;
    return <>
      <TaskSelection ctxRef={ref} />
      <output>{Object.keys(rowSelection).sort().join(",")}</output>
    </>;
  }
  render(<Harness />);
  const checkbox = screen.getByRole("checkbox", { name: "Chọn tất cả công việc đang hiển thị" });
  await userEvent.click(checkbox);
  expect(screen.getByText("hidden,visible")).toBeTruthy();
  await userEvent.click(checkbox);
  expect(screen.getByText("hidden")).toBeTruthy();
});
