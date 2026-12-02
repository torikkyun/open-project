import type { ProjectTasksState } from "../../hooks/use-project-tasks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableCell, TableRow } from "@/components/ui/table";

export function NewTaskRow({
  tasks,
  onSubmit,
}: {
  tasks: ProjectTasksState;
  onSubmit: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (document.activeElement?.getAttribute("aria-label") !== "Tìm công việc") {
      inputRef.current?.focus();
    }
  }, []);
  if (!tasks.newTask) return null;
  return (
      <TableRow className="h-9 bg-muted/40">
        <TableCell className="w-8 bg-muted/40 py-1 pr-0" />
        <TableCell className="bg-muted/40 py-1" />
        <TableCell className="bg-muted/40 py-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="size-5 shrink-0" />
            <Input
              ref={inputRef}
              value={tasks.newTask.title}
              onChange={(event) =>
                tasks.setNewTask({
                  ...tasks.newTask!,
                  title: event.target.value,
                })
              }
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  const today = new Date().toISOString().split("T")[0];
                  tasks.setNewTask({
                    ...tasks.newTask!,
                    startAt: today,
                  });
                  setTimeout(() => onSubmit(), 0);
                }
                if (event.key === "Escape") tasks.setNewTask(null);
              }}
              placeholder="Nhập tên công việc và nhấn Enter để tạo"
              aria-label="Tiêu đề công việc mới"
              maxLength={200}
              className="min-w-0 flex-1"
            />
            <Button
              type="button"
              size="sm"
              disabled={!tasks.newTask.title.trim() || tasks.createPending}
              onClick={() => {
                const today = new Date().toISOString().split("T")[0];
                tasks.setNewTask({
                  ...tasks.newTask!,
                  startAt: today,
                });
                setTimeout(() => onSubmit(), 0);
              }}
            >
              {tasks.createPending ? "Đang tạo..." : "Tạo"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={tasks.createPending}
              onClick={() => tasks.setNewTask(null)}
            >
              Hủy
            </Button>
          </div>
        </TableCell>
        <TableCell className="bg-muted/40 py-1" />
        <TableCell className="bg-muted/40 py-1" />
        <TableCell className="bg-muted/40 py-1" />
      </TableRow>
  );
}
import { useEffect, useRef } from "react";
