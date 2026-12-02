import type { UUID } from "@/api/types/common";
import type { Task, TaskUpdate } from "@/api/types/tasks";
import type { User } from "@/api/types/users";
import { TaskLabels } from "../collaboration/task-labels";
import { TaskDetailTitle } from "./task-detail-title";

export function TaskDetailTitleBlock({
  projectId,
  task,
  parentTask,
  parentCode,
  membersById,
  updateTask,
}: {
  projectId: UUID;
  task: Task;
  parentTask: Task | null;
  parentCode?: string;
  membersById: Map<UUID, User>;
  updateTask: (taskId: UUID, changes: TaskUpdate) => void;
}) {
  const creator = membersById.get(task.created_by);

  return (
    <div className="flex shrink-0 flex-col gap-1 px-4 pt-4 sm:px-5">
      <TaskLabels projectId={projectId} task={task} />
      <TaskDetailTitle task={task} updateTask={updateTask} />
      <p className="px-1 text-meta text-muted-foreground">
        Tạo bởi {creator?.full_name ?? "Không rõ"}
        {parentTask && (
          <>
            {" "}
            · Công việc cha: {parentCode ? `${parentCode} ` : ""}
            {parentTask.title}
          </>
        )}
      </p>
    </div>
  );
}
