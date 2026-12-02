import type { TaskPriority, UUID } from "@/api/types/common";
import type { Task, TaskUpdate } from "@/api/types/tasks";
import type { User } from "@/api/types/users";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SelectField } from "@/components/common/select-field";
import { TaskPriorityIcon } from "@/components/common/task-priority-icon";
import { TaskStatusIcon } from "@/components/common/task-status-icon";
import { priorities } from "@/constants/task-priorities";
import { useProjectStatuses } from "@/services/statuses.service";
import { MemberCombobox } from "./member-combobox";
import { MetaField } from "./meta-field";

export function TaskFieldsPanel({
  projectId,
  task,
  code,
  members,
  updateTask,
}: {
  projectId: UUID;
  task: Task;
  code: string;
  members: User[];
  updateTask: (taskId: UUID, changes: Partial<TaskUpdate>) => void;
}) {
  const statusesQuery = useProjectStatuses(projectId);

  return (
    <div className="flex flex-col gap-3">
      <MetaField label="Trạng thái">
        <SelectField
          options={(statusesQuery.data ?? []).map((status) => ({
            value: status.id,
            label: status.name,
            icon: <TaskStatusIcon status={status} />,
          }))}
          value={task.status_id}
          onValueChange={(statusId) => {
            if (statusId) updateTask(task.id, { status_id: statusId });
          }}
          label={`Trạng thái ${code}`}
          size="sm"
          variant="ghost"
          className="min-w-0"
        />
      </MetaField>

      <MetaField label="Ưu tiên">
        <SelectField
          options={priorities.map((priority) => ({
            value: priority.value,
            label: priority.label,
            icon: <TaskPriorityIcon priority={priority.value} />,
          }))}
          value={task.priority}
          onValueChange={(priority) => {
            if (priority) {
              updateTask(task.id, { priority: priority as TaskPriority });
            }
          }}
          label={`Độ ưu tiên ${code}`}
          size="sm"
          variant="ghost"
          className="min-w-0"
        />
      </MetaField>

      <MetaField label="Người thực hiện">
        <MemberCombobox
          label={`Người thực hiện ${code}`}
          value={task.assignee_id ?? ""}
          members={members}
          size="sm"
          variant="ghost"
          clearable
          onChange={(assigneeId) =>
            updateTask(task.id, { assignee_id: assigneeId || null })
          }
        />
      </MetaField>

      <MetaField label="Người báo cáo">
        <MemberCombobox
          label={`Người báo cáo ${code}`}
          value={task.reporter_id}
          members={members}
          size="sm"
          variant="ghost"
          onChange={(reporterId) => {
            if (reporterId) updateTask(task.id, { reporter_id: reporterId });
          }}
        />
      </MetaField>

      {statusesQuery.error && (
        <Alert variant="destructive">
          <AlertDescription>{statusesQuery.error.message}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
