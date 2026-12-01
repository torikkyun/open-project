import { useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { UUID } from "@/api/types/common";
import type { User } from "@/api/types/users";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { TaskDetailSheet } from "@/features/tasks/components/detail/task-detail-sheet";
import { useProjectMembers } from "@/services/members.service";
import { useProjects } from "@/services/projects.service";
import {
  useProjectTasks,
  useTask,
  useUpdateTask,
} from "@/services/tasks.service";
import { buildTaskCodes, taskCodeFor } from "@/utils/task-code";

export function TaskPage({
  projectId,
  taskId,
}: {
  projectId: UUID;
  taskId: UUID;
}) {
  const navigate = useNavigate();
  const task = useTask(projectId, taskId);
  const members = useProjectMembers(projectId);
  const projects = useProjects();
  const parent = useTask(projectId, task.data?.parent_task_id ?? null);
  const projectTasks = useProjectTasks(projectId);
  const mutation = useUpdateTask(projectId);
  const project = projects.data?.find((item) => item.id === projectId);
  const codes = useMemo(
    () =>
      buildTaskCodes(projectTasks.data ?? [], project?.project_key ?? ""),
    [projectTasks.data, project?.project_key],
  );
  const error =
    task.error ??
    members.error ??
    projects.error ??
    parent.error ??
    projectTasks.error;
  const membersById = new Map<UUID, User>(
    (members.data ?? []).map((member) => [member.id, member]),
  );
  if (error)
    return (
      <Alert variant="destructive">
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  if (
    task.isPending ||
    members.isPending ||
    projects.isPending ||
    projectTasks.isPending ||
    (task.data?.parent_task_id && parent.isPending)
  )
    return <p className="p-6">Đang tải công việc...</p>;
  if (!project) return <p className="p-6">Không tìm thấy dự án.</p>;
  return (
    <TaskDetailSheet
      projectId={projectId}
      projectKey={project.project_key}
      task={task.data ?? null}
      parentTask={parent.data ?? null}
      code={
        task.data
          ? taskCodeFor(codes, task.data, project.project_key)
          : undefined
      }
      parentCode={
        parent.data
          ? taskCodeFor(codes, parent.data, project.project_key)
          : undefined
      }
      members={members.data ?? []}
      membersById={membersById}
      updateTask={(_id, changes) =>
        mutation.mutate({ taskId: _id, changes })
      }
      onClose={() =>
        void navigate({ to: "/projects/$projectId", params: { projectId } })
      }
      error={mutation.error}
    />
  );
}
