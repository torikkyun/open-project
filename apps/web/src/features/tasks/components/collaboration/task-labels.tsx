import type { CSSProperties } from "react";
import { Plus } from "lucide-react";

import type { UUID } from "@/api/types/common";
import type { Task } from "@/api/types/tasks";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useProjectLabels } from "@/services/labels.service";
import { useTaskLabelsMutation } from "@/services/collaboration.service";

export function TaskLabels({
  projectId,
  task,
}: {
  projectId: UUID;
  task: Task;
}) {
  const labelsQuery = useProjectLabels(projectId);
  const labelMutation = useTaskLabelsMutation(projectId, task.id);
  const selectedIds = task.labels.map((label) => label.id);
  const error = labelsQuery.error ?? labelMutation.error;

  function toggle(labelId: string, checked: boolean) {
    const next = checked
      ? [...selectedIds, labelId]
      : selectedIds.filter((id) => id !== labelId);
    labelMutation.mutate(next);
  }

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1">
      {task.labels.map((label) => (
        <span
          key={label.id}
          className="inline-flex h-5 items-center gap-1.5 rounded-md border border-border/70 bg-muted/40 px-1.5 text-meta font-medium text-foreground/80"
        >
          <span
            className="size-1.5 rounded-full bg-(--label-color)"
            style={{ "--label-color": label.color } as CSSProperties}
            aria-hidden="true"
          />
          {label.name}
        </span>
      ))}

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="xs"
              aria-label="Sửa nhãn công việc"
              disabled={labelMutation.isPending}
            />
          }
        >
          <Plus aria-hidden="true" />
          Nhãn
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-52">
          <DropdownMenuLabel>Nhãn dự án</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {labelsQuery.isPending ? (
            <p className="px-2 py-1.5 text-sm text-muted-foreground">
              Đang tải nhãn...
            </p>
          ) : labelsQuery.data?.length ? (
            labelsQuery.data.map((label) => (
              <DropdownMenuCheckboxItem
                key={label.id}
                checked={selectedIds.includes(label.id)}
                onCheckedChange={(checked) => toggle(label.id, checked)}
              >
                <span
                  className="size-2 rounded-full bg-(--label-color)"
                  style={{ "--label-color": label.color } as CSSProperties}
                  aria-hidden="true"
                />
                {label.name}
              </DropdownMenuCheckboxItem>
            ))
          ) : (
            <p className="px-2 py-1.5 text-sm text-muted-foreground">
              Chưa có nhãn.
            </p>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {error && (
        <p role="alert" className="text-meta text-destructive">
          {error.message}
        </p>
      )}
    </div>
  );
}
