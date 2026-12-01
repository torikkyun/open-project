import type { UUID } from "@/api/types/common";
import type { Task, TaskUpdate } from "@/api/types/tasks";
import type { User } from "@/api/types/users";
import { TaskDetailSheet } from "../detail/task-detail-sheet";

export function TimelineDetailSheet({
  projectId,
  projectKey,
  task,
  parentTask,
  code,
  parentCode,
  members,
  membersById,
  updateTask,
  onClose,
  error,
}: {
  projectId: UUID;
  projectKey: string;
  task: Task | null;
  parentTask: Task | null;
  code?: string;
  parentCode?: string;
  members: User[];
  membersById: Map<UUID, User>;
  updateTask: (taskId: UUID, changes: TaskUpdate) => void;
  onClose: () => void;
  error?: Error | null;
}) {
  return (
    <TaskDetailSheet
      projectId={projectId}
      projectKey={projectKey}
      task={task}
      parentTask={parentTask}
      code={code}
      parentCode={parentCode}
      members={members}
      membersById={membersById}
      updateTask={updateTask}
      onClose={onClose}
      error={error}
    />
  );
}
