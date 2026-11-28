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
  if (!tasks.newTask) return null;
  return (
    <TableRow className="h-12 bg-muted/40">
      <TableCell className="sticky left-0 z-20 bg-muted/40" />
      <TableCell className="sticky left-[3.25rem] z-10 min-w-[24rem] bg-muted/40">
        <div className="flex min-w-0 items-center gap-2">
          {tasks.newTask.parentTaskId ? (
            <span className="ml-6 size-6 shrink-0" />
          ) : (
            <span className="size-6 shrink-0" />
          )}
          <Input
            autoFocus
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
            className="shrink-0"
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
            className="shrink-0"
            disabled={tasks.createPending}
            onClick={() => tasks.setNewTask(null)}
          >
            Hủy
          </Button>
        </div>
      </TableCell>
      <TableCell className="bg-muted/40" />
      <TableCell className="bg-muted/40" />
      <TableCell className="bg-muted/40" />
    </TableRow>
  );
}
