import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import type { UUID } from "@/api/types/common";
import { useProjectStatuses } from "@/services/statuses.service";
import { useProjectTasks } from "@/services/tasks.service";
import { focusSummary } from "../utils/focus-summary";

export function ProjectFocus({ projectId }: { projectId: UUID }) {
  const tasks = useProjectTasks(projectId);
  const statuses = useProjectStatuses(projectId);

  if (tasks.isPending || statuses.isPending) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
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
      className="flex shrink-0 flex-wrap items-center gap-1.5 text-meta text-muted-foreground"
    >
      <p className="inline-flex items-baseline gap-1 rounded-lg bg-muted/60 px-2 py-1">
        <span className="text-sm font-semibold tracking-tightest text-foreground tabular-nums">
          {started}
        </span>
        đang thực hiện
      </p>
      <p className="inline-flex items-baseline gap-1 rounded-lg bg-muted/60 px-2 py-1">
        <span className="text-sm font-semibold tracking-tightest text-foreground tabular-nums">
          {dueSoon}
        </span>
        đến hạn trong 7 ngày
      </p>
    </section>
  );
}
