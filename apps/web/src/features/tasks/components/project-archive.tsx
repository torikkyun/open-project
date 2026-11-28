import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UUID } from "@/api/types/common";
import { archiveTask, listAllTasks } from "@/api/endpoints/tasks";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function ProjectArchive({
  projectId,
  projectKey,
}: {
  projectId: UUID;
  projectKey: string;
}) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["project-archived-tasks", projectId],
    queryFn: () => listAllTasks(projectId, true),
  });
  const restore = useMutation({
    mutationFn: (id: UUID) => archiveTask(projectId, id, false),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({
          queryKey: ["project-archived-tasks", projectId],
        }),
        client.invalidateQueries({ queryKey: ["project-tasks", projectId] }),
        client.invalidateQueries({
          queryKey: ["project-filtered-tasks", projectId],
        }),
        client.invalidateQueries({ queryKey: ["my-tasks"] }),
      ]),
  });
  const archived = query.data?.filter((task) => task.archived_at) ?? [];
  return (
    <section className="flex flex-col gap-4 overflow-auto p-4">
      <h2 className="font-medium">Công việc đã lưu trữ</h2>
      {(query.error || restore.error) && (
        <Alert variant="destructive">
          <AlertDescription>
            {(query.error ?? restore.error)?.message}
          </AlertDescription>
        </Alert>
      )}
      {query.isPending ? (
        <p>Đang tải...</p>
      ) : !query.error && archived.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Chưa có công việc lưu trữ.
        </p>
      ) : (
        archived.map((task) => (
          <div
            key={task.id}
            className="flex items-center justify-between gap-4 border-b py-3"
          >
            <span>
              {projectKey}-{task.task_number} · {task.title}
            </span>
            <Button
              variant="outline"
              disabled={restore.isPending}
              onClick={() => restore.mutate(task.id)}
            >
              Khôi phục
            </Button>
          </div>
        ))
      )}
    </section>
  );
}
