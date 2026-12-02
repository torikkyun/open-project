import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "cn";

import type { UUID } from "@/api/types/common";
import type { Task, TaskUpdate } from "@/api/types/tasks";
import type { User } from "@/api/types/users";
import { useTaskComments, useTaskFeed } from "@/services/collaboration.service";
import { TaskActivityPanel } from "./task-activity-panel";
import { TaskFieldsPanel } from "./task-fields-panel";
import { TaskSchedulePanel } from "./task-schedule-panel";
import { TaskCommentsPanel } from "../comments/task-comments-panel";
import { TaskWatchers } from "../collaboration/task-watchers";

export function TaskDetailRail({
  projectId,
  task,
  code,
  members,
  membersById,
  parentTask,
  updateTask,
  className,
}: {
  projectId: UUID;
  task: Task;
  code: string;
  members: User[];
  membersById: Map<UUID, User>;
  parentTask: Task | null;
  updateTask: (taskId: UUID, changes: Partial<TaskUpdate>) => void;
  className?: string;
}) {
  const commentsQuery = useTaskComments(projectId, task.id);
  const feedQuery = useTaskFeed(projectId, task.id);
  const comments = commentsQuery.data ?? [];
  const feed = feedQuery.data ?? [];
  const events = feed.filter((item) => item.type === "event" && item.event);
  const commentsError = commentsQuery.error ?? feedQuery.error;

  return (
    <div className={cn("min-w-0 lg:flex lg:min-h-0 lg:flex-col", className)}>
      <Tabs defaultValue="detail" className="flex min-h-0 flex-1 flex-col gap-0">
        <div className="sticky top-0 z-10 shrink-0 border-b border-border/70 bg-background px-3 py-2 lg:static">
          <TabsList className="h-8 w-full items-stretch justify-stretch">
            <TabsTrigger value="detail" className="text-compact">
              Chi tiết
            </TabsTrigger>
            <TabsTrigger value="talk" className="text-compact">
              Trao đổi
              <span className="text-meta tabular-nums text-muted-foreground">
                {comments.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="activity" className="text-compact">
              Hoạt động
              <span className="text-meta tabular-nums text-muted-foreground">
                {events.length}
              </span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent
          value="detail"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-6"
        >
          <TaskFieldsPanel
            projectId={projectId}
            task={task}
            code={code}
            members={members}
            updateTask={updateTask}
          />
          <div className="my-4 border-t border-border/60" />
          <TaskSchedulePanel
            projectId={projectId}
            task={task}
            code={code}
            membersById={membersById}
            parentTask={parentTask}
            updateTask={updateTask}
          />
          <div className="my-4 border-t border-border/60" />
          <TaskWatchers projectId={projectId} taskId={task.id} />
        </TabsContent>

        <TabsContent
          value="talk"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-6"
        >
          <TaskCommentsPanel
            projectId={projectId}
            taskId={task.id}
            membersById={membersById}
            comments={comments}
            feed={feed}
            pending={commentsQuery.isPending || feedQuery.isPending}
            error={commentsError}
          />
        </TabsContent>

        <TabsContent
          value="activity"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-6"
        >
          <TaskActivityPanel
            entries={events}
            pending={feedQuery.isPending}
            error={feedQuery.error}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
