import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { api, type TaskUpdate, type UUID, type User } from "@/api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { TaskDetailSheet } from "@/features/projects/components/task-detail";

export function TaskPage({
  projectId,
  taskId,
}: {
  projectId: UUID;
  taskId: UUID;
}) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const task = useQuery({
    queryKey: ["task", projectId, taskId],
    queryFn: () => api.getTask(projectId, taskId),
  });
  const members = useQuery({
    queryKey: ["project-members", projectId],
    queryFn: () => api.listMembers(projectId),
  });
  const projects = useQuery({
    queryKey: ["projects"],
    queryFn: api.listProjects,
  });
  const parent = useQuery({
    queryKey: ["task", projectId, task.data?.parent_task_id],
    queryFn: () => api.getTask(projectId, task.data!.parent_task_id!),
    enabled: !!task.data?.parent_task_id,
  });
  const mutation = useMutation({
    mutationFn: (changes: TaskUpdate) =>
      api.updateTask(projectId, taskId, changes),
    onSuccess: (updated) => {
      client.setQueryData(["task", projectId, taskId], updated);
      void client.invalidateQueries({ queryKey: ["project-tasks", projectId] });
      void client.invalidateQueries({
        queryKey: ["project-filtered-tasks", projectId],
      });
      void client.invalidateQueries({
        queryKey: ["task-collaboration", projectId, taskId],
      });
      void client.invalidateQueries({ queryKey: ["my-tasks"] });
    },
  });
  const error = task.error ?? members.error ?? projects.error ?? parent.error;
  const project = projects.data?.find((item) => item.id === projectId);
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
      members={members.data ?? []}
      membersById={membersById}
      updateTask={(_id, changes) => mutation.mutate(changes)}
      onClose={() =>
        void navigate({ to: "/projects/$projectId", params: { projectId } })
      }
      error={mutation.error}
    />
  );
}
