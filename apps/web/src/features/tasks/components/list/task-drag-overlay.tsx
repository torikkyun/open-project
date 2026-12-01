import { DragOverlay } from "@dnd-kit/react";
import type { Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";
import { taskCodeFor } from "@/utils/task-code";

export function TaskDragOverlay({
  activeTask,
  shortProjectKey,
  codes,
  collapsedTasks,
  childrenByParent,
}: {
  activeTask: Task | null;
  shortProjectKey: string;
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
            <div className="flex items-center gap-2 px-3 py-2 text-sm">
              <span className="font-mono text-xs text-muted-foreground">
                {taskCodeFor(codes, activeTask, shortProjectKey)}
              </span>
              <span className="truncate">{activeTask.title}</span>
            </div>
            {activeTask.parent_task_id === null &&
              !collapsedTasks[activeTask.id] &&
              (childrenByParent.get(activeTask.id) ?? []).map((child) => (
                <div
                  key={child.id}
                  className="flex items-center gap-2 border-t px-3 py-2 pl-8 text-sm text-muted-foreground"
                >
                  <span className="font-mono text-xs">
                    {taskCodeFor(codes, child, shortProjectKey)}
                  </span>
                  <span className="truncate">{child.title}</span>
                </div>
              ))}
          </div>
        )}
      </DragOverlay>
  );
}
