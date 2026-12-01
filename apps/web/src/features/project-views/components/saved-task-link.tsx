import { Link } from "@tanstack/react-router";
import { Button as AgentButton } from "@ui-sdk/react/button";

import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";
import { taskCodeFor } from "@/utils/task-code";

type Props = {
  tasks: Task[];
  statuses: ProjectStatus[];
  projectId: UUID;
  projectKey: string;
  codes?: Map<UUID, string>;
};


export function TaskLink({
  task,
  projectId,
  projectKey,
  codes,
}: Pick<Props, "projectId" | "projectKey" | "codes"> & { task: Task }) {
  const code = taskCodeFor(codes ?? new Map(), task, projectKey);
  return (
    <AgentButton
      render={
        <Link
          to="/projects/$projectId/tasks/$taskId"
          params={{ projectId, taskId: task.id }}
        />
      }
      aria-label={`Mở ${code}: ${task.title}`}
      className="block rounded-md px-2 py-2 text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="font-mono text-muted-foreground">{code}</span>{" "}
      {task.title}
      {task.archived_at ? " (đã lưu trữ)" : ""}
    </AgentButton>
  );
}
