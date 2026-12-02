import type { UUID } from "@/api/types/common";
import type { Task, TaskUpdate } from "@/api/types/tasks";
import type { User } from "@/api/types/users";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DatePickerField } from "@/components/common/date-picker-field";
import { useArchiveTask } from "@/services/tasks.service";
import { MetaField } from "./meta-field";
import { dateInputValue, dateText, dateValue } from "../../utils/task-dates";

export function TaskSchedulePanel({
  projectId,
  task,
  code,
  membersById,
  parentTask,
  updateTask,
}: {
  projectId: UUID;
  task: Task;
  code: string;
  membersById: Map<UUID, User>;
  parentTask: Task | null;
  updateTask: (taskId: UUID, changes: Partial<TaskUpdate>) => void;
}) {
  const archiveMutation = useArchiveTask(projectId);
  const creator = membersById.get(task.created_by);

  return (
    <div className="flex flex-col gap-3">
      <MetaField label="Ngày bắt đầu">
        <DatePickerField
          value={dateInputValue(task.start_at) || null}
          onChange={(next) =>
            updateTask(task.id, { start_at: next ? dateValue(next) : null })
          }
          label={`Ngày bắt đầu ${code}`}
          size="sm"
          variant="ghost"
          clearable
          className="min-w-0"
        />
      </MetaField>

      <MetaField label="Hạn chót">
        <DatePickerField
          value={dateInputValue(task.due_at) || null}
          onChange={(next) =>
            updateTask(task.id, { due_at: next ? dateValue(next) : null })
          }
          label={`Hạn chót ${code}`}
          max={parentTask ? dateInputValue(parentTask.due_at) : undefined}
          size="sm"
          variant="ghost"
          clearable
          className="min-w-0"
        />
      </MetaField>

      <div className="border-t border-border/60 pt-3 text-meta text-muted-foreground">
        Tạo bởi {creator?.full_name ?? "Không rõ"} · {dateText(task.created_at)}
        <br />
        Cập nhật {dateText(task.updated_at)}
      </div>

      {parentTask && (
        <p className="text-meta text-muted-foreground">
          Công việc cha: {parentTask.title}
        </p>
      )}

      {task.archived_at && (
        <p className="rounded-md bg-muted/60 px-2 py-1.5 text-meta">
          Công việc đã được lưu trữ.
        </p>
      )}

      {archiveMutation.error && (
        <Alert variant="destructive">
          <AlertDescription>{archiveMutation.error.message}</AlertDescription>
        </Alert>
      )}

      <Button
        type="button"
        variant="outline"
        className="self-start"
        disabled={archiveMutation.isPending}
        onClick={() =>
          archiveMutation.mutate({
            taskId: task.id,
            archived: !task.archived_at,
          })
        }
      >
        {archiveMutation.isPending
          ? "Đang lưu..."
          : task.archived_at
            ? "Khôi phục công việc"
            : "Lưu trữ công việc"}
      </Button>
    </div>
  );
}
