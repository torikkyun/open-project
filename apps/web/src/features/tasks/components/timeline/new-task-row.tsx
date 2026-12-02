import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableCell, TableRow } from "@/components/ui/table";
import type { ProjectTasksState } from "../../hooks/use-project-tasks";

export function TimelineNewTaskRow({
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
    <TableRow className="h-task-row bg-muted/40">
      <TableCell />
      <TableCell>
        <div className="flex min-w-0 items-center gap-2">
          {tasks.newTask.parentTaskId ? (
            <span className="ml-6 size-6 shrink-0" />
          ) : (
            <span className="size-6 shrink-0" />
          )}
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
                onSubmit();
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
            className="shrink-0"
            disabled={!tasks.newTask.title.trim() || tasks.createPending}
            onClick={onSubmit}
          >
            {tasks.createPending ? "Đang tạo..." : "Tạo"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="shrink-0"
            disabled={tasks.createPending}
            onClick={() => tasks.setNewTask(null)}
          >
            Hủy
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
import { useEffect, useRef } from "react";
