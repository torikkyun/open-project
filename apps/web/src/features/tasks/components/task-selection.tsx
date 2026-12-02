import type { RefObject } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import type { Task } from "@/api/types/tasks";
import type { TaskListContext } from "./task-list-types";

export function TaskSelection({
  ctxRef,
  task,
}: {
  ctxRef: RefObject<TaskListContext>;
  task?: Task;
}) {
  const c = ctxRef.current;
  const rows = task ? [task] : c.visibleTasks;
  const count = rows.filter((item) => c.rowSelection[item.id]).length;
  return (
    <Checkbox
      aria-label={task ? `Chọn ${task.title}` : "Chọn tất cả công việc đang hiển thị"}
      checked={rows.length > 0 && count === rows.length}
      indeterminate={!task && count > 0 && count < rows.length}
      onCheckedChange={(checked) =>
        c.setRowSelection((selected) => {
          const next = { ...selected };
          for (const item of rows) {
            if (checked) next[item.id] = true;
            else delete next[item.id];
          }
          return next;
        })
      }
    />
  );
}
