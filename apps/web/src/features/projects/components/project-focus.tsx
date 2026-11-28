import { useQuery } from "@tanstack/react-query";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import type { UUID } from "@/api/types/common";
import { listAllTasks } from "@/api/endpoints/tasks";
import { listStatuses } from "@/api/endpoints/statuses";
import { focusSummary } from "../utils/focus-summary";

export function ProjectFocus({ projectId }: { projectId: UUID }) {
  const tasks = useQuery({
    queryKey: ["project-tasks", projectId],
    queryFn: () => listAllTasks(projectId),
  });
  const statuses = useQuery({
    queryKey: ["project-statuses", projectId],
    queryFn: () => listStatuses(projectId),
  });

  if (tasks.isPending || statuses.isPending) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner /> Đang tải tổng quan...
      </div>
    );
  }
  if (tasks.error || statuses.error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          {(tasks.error ?? statuses.error)?.message}
        </AlertDescription>
      </Alert>
    );
  }

  const { started, dueSoon } = focusSummary(
    tasks.data ?? [],
    statuses.data ?? [],
    Date.now(),
  );
  return (
    <section
      aria-label="Tổng quan công việc"
      className="flex flex-wrap gap-x-8 gap-y-2 rounded-xl bg-muted/50 px-4 py-3 text-sm"
    >
      <p>
        <span className="font-semibold tabular-nums">{started}</span>{" "}
        <span className="text-muted-foreground">đang thực hiện</span>
      </p>
      <p>
        <span className="font-semibold tabular-nums">{dueSoon}</span>{" "}
        <span className="text-muted-foreground">đến hạn trong 7 ngày</span>
      </p>
    </section>
  );
}
