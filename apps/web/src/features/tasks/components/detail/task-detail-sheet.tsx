import type { UUID } from "@/api/types/common";
import type { Task, TaskUpdate } from "@/api/types/tasks";
import type { User } from "@/api/types/users";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { TaskDetail } from "../task-detail";

export function TaskDetailSheet({
  projectId,
  projectKey,
  task,
  parentTask,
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
  members: User[];
  membersById: Map<UUID, User>;
  updateTask: (taskId: UUID, changes: TaskUpdate) => void;
  onClose: () => void;
  error?: Error | null;
}) {
  return (
    <Sheet
      open={task !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
      >
        {task && (
          <>
            <SheetTitle className="sr-only">{task.title}</SheetTitle>
            <TaskDetail
              key={task.id}
              projectId={projectId}
              projectKey={projectKey}
              task={task}
              parentTask={parentTask}
              members={members}
              membersById={membersById}
              updateTask={updateTask}
              error={error}
            />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
