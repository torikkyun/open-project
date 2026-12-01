import { DragOverlay } from "@dnd-kit/react";

import type { UUID } from "@/api/types/common";
import type { Task } from "@/api/types/tasks";
import { taskCodeFor } from "@/utils/task-code";

export function TimelineDragOverlay({
  activeTask,
  keyPrefix,
  codes,
  collapsedTasks,
  childrenByParent,
}: {
  activeTask: Task | null;
  keyPrefix: string;
  codes: Map<UUID, string>;
  collapsedTasks: Record<UUID, true>;
  childrenByParent: Map<UUID, Task[]>;
}) {
  return (
    <DragOverlay>
      {activeTask && (
        <div
          aria-hidden="true"
          className="w-fit max-w-[calc(100vw-2rem)] overflow-hidden rounded-md border bg-background shadow-lg"
        >
          <div className="truncate px-3 py-2 text-sm">
            {taskCodeFor(codes, activeTask, keyPrefix)} {activeTask.title}
          </div>
          {activeTask.parent_task_id === null &&
            !collapsedTasks[activeTask.id] &&
            (childrenByParent.get(activeTask.id) ?? []).map((child) => (
              <div
                key={child.id}
                className="truncate border-t px-3 py-2 pl-8 text-sm text-muted-foreground"
              >
                {taskCodeFor(codes, child, keyPrefix)} {child.title}
              </div>
            ))}
        </div>
      )}
    </DragOverlay>
  );
}
