import { useMemo } from "react";
import type { UUID } from "@/api/types/common";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  useArchiveTask,
  useArchivedTasks,
  useProjectTasks,
} from "@/services/tasks.service";
import { buildTaskCodes, taskCodeFor } from "@/utils/task-code";

export function ProjectArchive({
  projectId,
  projectKey,
}: {
  projectId: UUID;
  projectKey: string;
}) {
  const query = useArchivedTasks(projectId);
  const active = useProjectTasks(projectId);
  const restore = useArchiveTask(projectId);
  const archived = query.data ?? [];
  const codes = useMemo(
    () =>
      buildTaskCodes(
        [...(active.data ?? []), ...archived],
        projectKey,
      ),
    [active.data, archived, projectKey],
  );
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
              {taskCodeFor(codes, task, projectKey)} · {task.title}
            </span>
            <Button
              variant="outline"
              disabled={restore.isPending}
              onClick={() =>
                restore.mutate({ taskId: task.id, archived: false })
              }
            >
              Khôi phục
            </Button>
          </div>
        ))
      )}
    </section>
  );
}
