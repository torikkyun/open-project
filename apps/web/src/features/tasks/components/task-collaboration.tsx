import type { UUID } from "@/api/types/common";
import type { Task } from "@/api/types/tasks";
import { ChecklistSection } from "./collaboration/checklist-section";
import { TaskLabels } from "./collaboration/task-labels";
import { TaskLinks } from "./collaboration/task-links";
import { TaskWatchers } from "./collaboration/task-watchers";

export function TaskCollaboration({
  projectId,
  task,
}: {
  projectId: UUID;
  task: Task;
}) {
  return (
    <div className="flex flex-col gap-6 p-4">
      <TaskLabels projectId={projectId} task={task} />
      <ChecklistSection projectId={projectId} task={task} />
      <TaskLinks projectId={projectId} task={task} />
      <TaskWatchers projectId={projectId} taskId={task.id} />
    </div>
  );
}
