import type { UUID } from "@/api/types/common";
import type { Task } from "@/api/types/tasks";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import {
  useTaskLabelsMutation,
} from "@/services/collaboration.service";
import { useProjectLabels } from "@/services/labels.service";

export function TaskLabels({
  projectId,
  task,
}: {
  projectId: UUID;
  task: Task;
}) {
  const labels = useProjectLabels(projectId);
  const labelMutation = useTaskLabelsMutation(projectId, task.id);

  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-medium">Nhãn</h3>
      {labelMutation.error && (
        <Alert variant="destructive">
          <AlertDescription>{labelMutation.error.message}</AlertDescription>
        </Alert>
      )}
      {labels.isPending ? (
        <p>Đang tải nhãn...</p>
      ) : labels.data?.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có nhãn.</p>
      ) : (
        <div className="flex flex-wrap gap-4">
          {labels.data?.map((label) => (
            <label key={label.id} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={task.labels.some((item) => item.id === label.id)}
                disabled={labelMutation.isPending}
                onCheckedChange={(checked) =>
                  labelMutation.mutate(
                    checked
                      ? [...task.labels.map((item) => item.id), label.id]
                      : task.labels
                          .filter((item) => item.id !== label.id)
                          .map((item) => item.id),
                  )
                }
              />
              {label.name}
            </label>
          ))}
        </div>
      )}
    </section>
  );
}
