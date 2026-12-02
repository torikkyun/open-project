import type { UUID } from "@/api/types/common";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Toaster } from "@/components/ui/toast";
import { useArchivedTasks, useProjectTasks } from "@/services/tasks.service";
import { LabelsSection } from "./components/labels-section";
import { StatusesSection } from "./components/statuses-section";

export function ProjectSettings({
  projectId,
  isOwner,
}: {
  projectId: UUID;
  isOwner: boolean;
}) {
  const active = useProjectTasks(projectId);
  const archived = useArchivedTasks(projectId);
  const usageReady =
    !active.isPending &&
    !archived.isPending &&
    !active.error &&
    !archived.error;
  const tasks = [...(active.data ?? []), ...(archived.data ?? [])];

  async function refreshUsage() {
    const [activeResult, archivedResult] = await Promise.all([
      active.refetch(),
      archived.refetch(),
    ]);
    if (activeResult.error) throw activeResult.error;
    if (archivedResult.error) throw archivedResult.error;
    return [...(activeResult.data ?? []), ...(archivedResult.data ?? [])];
  }

  return (
    <Toaster>
      <div className="flex flex-col gap-8 overflow-auto p-4">
        {!usageReady && (
          <Alert
            variant={active.error || archived.error ? "destructive" : "default"}
          >
            <AlertDescription>
              {active.error || archived.error
                ? "Không thể tải số công việc sử dụng. Không thể xoá cho đến khi tải lại thành công."
                : "Đang tải số công việc sử dụng..."}
            </AlertDescription>
          </Alert>
        )}
        <StatusesSection
          projectId={projectId}
          isOwner={isOwner}
          tasks={tasks}
          usageReady={usageReady}
          refreshUsage={refreshUsage}
        />
        <LabelsSection
          projectId={projectId}
          tasks={tasks}
          usageReady={usageReady}
          refreshUsage={refreshUsage}
        />
      </div>
    </Toaster>
  );
}
