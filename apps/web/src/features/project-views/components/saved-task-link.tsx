
import { Link } from "@tanstack/react-router";
import { Button as AgentButton } from "@ui-sdk/react/button";

import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";





type Props = {
  tasks: Task[];
  statuses: ProjectStatus[];
  projectId: UUID;
  projectKey: string;
};


export function TaskLink({
  task,
  projectId,
  projectKey,
}: Pick<Props, "projectId" | "projectKey"> & { task: Task }) {
  return (
    <AgentButton
      render={
        <Link
          to="/projects/$projectId/tasks/$taskId"
          params={{ projectId, taskId: task.id }}
        />
      }
      aria-label={`Mở ${projectKey}-${task.task_number}: ${task.title}`}
      className="block rounded-md px-2 py-2 text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="font-mono text-muted-foreground">
        {projectKey}-{task.task_number}
      </span>{" "}
      {task.title}
      {task.archived_at ? " (đã lưu trữ)" : ""}
    </AgentButton>
  );
}

