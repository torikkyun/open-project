import { X } from "lucide-react";

import type { UUID } from "@/api/types/common";
import type { Task } from "@/api/types/tasks";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TaskStatusIcon } from "@/components/common/task-status-icon";
import { useProjectStatuses } from "@/services/statuses.service";

export function TaskDetailHeader({
  projectId,
  projectKey,
  task,
  code,
  onClose,
}: {
  projectId: UUID;
  projectKey: string;
  task: Task;
  code: string;
  onClose: () => void;
}) {
  const statusesQuery = useProjectStatuses(projectId);
  const status = statusesQuery.data?.find((item) => item.id === task.status_id);

  return (
    <div className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
      <span className="font-mono text-meta text-muted-foreground">{code}</span>
      <span className="hidden text-meta text-muted-foreground sm:inline" aria-hidden="true">
        /
      </span>
      <span className="hidden truncate text-compact text-muted-foreground sm:inline">
        Dự án {projectKey}
      </span>
      {task.archived_at && (
        <Badge variant="outline" className="hidden sm:inline-flex">
          Đã lưu trữ
        </Badge>
      )}
      <div className="ml-auto flex items-center gap-2">
        <Badge variant="secondary" className="gap-1.5">
          {status ? (
            <TaskStatusIcon status={status} className="size-4" />
          ) : (
            <span
              className="size-1.5 rounded-full bg-muted-foreground/50"
              aria-hidden="true"
            />
          )}
          <span className="max-w-32 truncate">
            {status?.name ?? task.status}
          </span>
        </Badge>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Đóng chi tiết"
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
