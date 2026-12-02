import type { UUID } from "@/api/types/common";
import type { Task, TaskUpdate } from "@/api/types/tasks";
import type { User } from "@/api/types/users";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { TaskAttachments } from "./task-attachments";
import { ChecklistSection } from "./collaboration/checklist-section";
import { TaskLinks } from "./collaboration/task-links";
import { TaskDescription } from "./detail/task-description";
import { TaskDetailHeader } from "./detail/task-detail-header";
import { TaskDetailRail } from "./detail/task-detail-rail";
import { TaskDetailTitleBlock } from "./detail/task-detail-title-block";

export function TaskDetail({
  projectId,
  projectKey,
  task,
  parentTask,
  code,
  parentCode,
  members,
  membersById,
  updateTask,
  error,
  onClose,
}: {
  projectId: UUID;
  projectKey: string;
  task: Task;
  parentTask: Task | null;
  code?: string;
  parentCode?: string;
  members: User[];
  membersById: Map<UUID, User>;
  updateTask: (taskId: UUID, changes: TaskUpdate) => void;
  error?: Error | null;
  onClose?: () => void;
}) {
  const prefix = projectKey.toUpperCase();
  const key = code ?? `${prefix}-${task.task_number}`;

  return (
    <>
      <TaskDetailHeader
        projectId={projectId}
        projectKey={projectKey}
        task={task}
        code={key}
        onClose={onClose ?? (() => undefined)}
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain lg:overflow-hidden">
        {error && (
          <div className="px-4 pt-3">
            <Alert variant="destructive">
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          </div>
        )}

        <TaskDetailTitleBlock
          projectId={projectId}
          task={task}
          parentTask={parentTask}
          parentCode={parentCode}
          membersById={membersById}
          updateTask={updateTask}
        />

        <div className="flex flex-col lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <main className="order-3 min-w-0 px-4 pt-4 pb-8 sm:px-5 lg:order-none lg:min-h-0 lg:overflow-y-auto">
            <section className="flex flex-col gap-1" aria-label="Mô tả">
              <h3 className="text-meta font-medium tracking-caps text-muted-foreground uppercase">
                Mô tả
              </h3>
              <TaskDescription task={task} updateTask={updateTask} />
            </section>

            <div className="my-5 border-t border-border/60" />
            <ChecklistSection projectId={projectId} task={task} />

            <div className="my-5 border-t border-border/60" />
            <TaskAttachments projectId={projectId} taskId={task.id} />

            <div className="my-5 border-t border-border/60" />
            <TaskLinks projectId={projectId} projectKey={projectKey} task={task} />
          </main>

          <TaskDetailRail
            projectId={projectId}
            task={task}
            code={key}
            members={members}
            membersById={membersById}
            parentTask={parentTask}
            updateTask={updateTask}
            className="order-2 border-t border-border/70 lg:order-none lg:min-h-0 lg:border-t-0 lg:border-l"
          />
        </div>
      </div>
    </>
  );
}
