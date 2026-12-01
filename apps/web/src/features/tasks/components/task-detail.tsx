import { useState } from "react";
import { X } from "lucide-react";

import type { TaskPriority, UUID } from "@/api/types/common";
import type { Task, TaskUpdate } from "@/api/types/tasks";
import type { User } from "@/api/types/users";
import { UserAvatar } from "@/components/common/user-avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  SheetHeader,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { DatePickerField } from "@/components/common/date-picker-field";
import { SelectField } from "@/components/common/select-field";
import { TaskPriorityIcon } from "@/components/common/task-priority-icon";
import { TaskStatusIcon } from "@/components/common/task-status-icon";
import { useProjectStatuses } from "@/services/statuses.service";
import { useArchiveTask } from "@/services/tasks.service";
import { priorities } from "@/constants/task-priorities";
import { projectKeyPrefix } from "@/utils/project-key";
import { dateInputValue, dateText, dateValue } from "../utils/task-dates";
import { TaskAttachments } from "./task-attachments";
import { TaskCollaboration } from "./task-collaboration";
import { TaskComments } from "./comments/task-comments";
import { MemberCombobox } from "./detail/member-combobox";

export function TaskDetail({
  projectId,
  projectKey,
  task,
  parentTask,
  code,
  parentCode,
  members,
  membersById,
  updateTask,
  error,
  onClose,
}: {
  projectId: UUID;
  projectKey: string;
  task: Task;
  parentTask: Task | null;
  code?: string;
  parentCode?: string;
  members: User[];
  membersById: Map<UUID, User>;
  updateTask: (taskId: UUID, changes: TaskUpdate) => void;
  error?: Error | null;
  onClose?: () => void;
}) {
  const statusesQuery = useProjectStatuses(projectId);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const prefix = projectKeyPrefix(projectKey).toUpperCase();
  const key = code ?? `${prefix}-${task.task_number}`;
  const creator = membersById.get(task.created_by);
  const archiveMutation = useArchiveTask(projectId);
  const statusOptions = (statusesQuery.data ?? []).map((status) => ({
    value: status.id,
    label: status.name,
    icon: <TaskStatusIcon status={status} />,
  }));
  const priorityOptions = priorities.map((priority) => ({
    value: priority.value,
    label: priority.label,
    icon: <TaskPriorityIcon priority={priority.value} />,
  }));

  return (
    <>
      <div className="border-b">
        <SheetHeader className="gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-heading text-base font-medium text-foreground font-mono text-primary">
              {key}
            </h2>
            <p className="sr-only text-sm text-muted-foreground">
              Chi tiết công việc {key}
            </p>
          </div>
          {onClose ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Đóng chi tiết"
              onClick={onClose}
            >
              <X />
            </Button>
          ) : null}
        </div>
        <Input
          value={title}
          aria-label={`Tiêu đề ${key}`}
          maxLength={200}
          className="h-8 border-transparent bg-transparent px-1 text-base font-medium hover:border-input focus-visible:border-ring"
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") {
              setTitle(task.title);
              event.currentTarget.blur();
            }
          }}
          onBlur={() => {
            const next = title.trim();
            if (!next || next === task.title) {
              setTitle(task.title);
              return;
            }
            updateTask(task.id, { title: next });
          }}
        />
        {parentTask && (
          <p className="text-sm text-muted-foreground">
            Công việc cha: {parentCode ?? `${prefix}-${parentTask.task_number}`}{" "}
            {parentTask.title}
          </p>
        )}
        </SheetHeader>
      </div>

      <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
        {error && (
          <Alert variant="destructive" className="m-4 mb-0">
            <AlertDescription>{error.message}</AlertDescription>
          </Alert>
        )}
        {archiveMutation.error && (
          <Alert variant="destructive">
            <AlertDescription>{archiveMutation.error.message}</AlertDescription>
          </Alert>
        )}
        <FieldGroup className="gap-3 p-4">
          <Field orientation="responsive">
            <FieldTitle>Người thực hiện</FieldTitle>
            <MemberCombobox
              label={`Người thực hiện ${key}`}
              value={task.assignee_id ?? ""}
              members={members}
              clearable
              onChange={(assigneeId) =>
                updateTask(task.id, { assignee_id: assigneeId || null })
              }
            />
          </Field>

          <Field orientation="responsive">
            <FieldTitle>Người báo cáo</FieldTitle>
            <MemberCombobox
              label={`Người báo cáo ${key}`}
              value={task.reporter_id}
              members={members}
              onChange={(reporterId) => {
                if (reporterId) {
                  updateTask(task.id, { reporter_id: reporterId });
                }
              }}
            />
          </Field>

          <Field orientation="responsive">
            <FieldTitle>Trạng thái</FieldTitle>
            <SelectField
              options={statusOptions}
              value={task.status_id}
              onValueChange={(statusId) => {
                if (statusId) {
                  updateTask(task.id, { status_id: statusId });
                }
              }}
              label={`Trạng thái ${key}`}
              className="min-w-0 sm:max-w-64"
            />
          </Field>

          <Field orientation="responsive">
            <FieldTitle>Độ ưu tiên</FieldTitle>
            <SelectField
              options={priorityOptions}
              value={task.priority}
              onValueChange={(priority) => {
                if (priority) {
                  updateTask(task.id, {
                    priority: priority as TaskPriority,
                  });
                }
              }}
              label={`Độ ưu tiên ${key}`}
              className="min-w-0 sm:max-w-64"
            />
          </Field>

          <Field orientation="responsive">
            <FieldTitle>Ngày bắt đầu</FieldTitle>
            <DatePickerField
              value={dateInputValue(task.start_at) || null}
              onChange={(next) =>
                updateTask(task.id, {
                  start_at: next ? dateValue(next) : null,
                })
              }
              label={`Ngày bắt đầu ${key}`}
              clearable
              className="min-w-0 sm:max-w-64"
            />
          </Field>

          <Field orientation="responsive">
            <FieldTitle>Hạn chót</FieldTitle>
            <DatePickerField
              value={dateInputValue(task.due_at) || null}
              onChange={(next) =>
                updateTask(task.id, {
                  due_at: next ? dateValue(next) : null,
                })
              }
              label={`Hạn chót ${key}`}
              max={parentTask ? dateInputValue(parentTask.due_at) : undefined}
              clearable
              className="min-w-0 sm:max-w-64"
            />
          </Field>

          <Field orientation="responsive">
            <FieldTitle>Người tạo</FieldTitle>
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <UserAvatar user={creator} />
              {creator?.full_name ?? "Không rõ"}
            </span>
          </Field>

          <Field orientation="responsive">
            <FieldTitle>Thời gian</FieldTitle>
            <span className="text-sm text-muted-foreground">
              Tạo {dateText(task.created_at)} · Cập nhật{" "}
              {dateText(task.updated_at)}
            </span>
          </Field>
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
            {task.archived_at ? "Khôi phục công việc" : "Lưu trữ công việc"}
          </Button>
        </FieldGroup>

        <Separator />
        <FieldGroup className="gap-2 p-4">
          <Field>
            <FieldLabel htmlFor="task-detail-description">Mô tả</FieldLabel>
            <Textarea
              id="task-detail-description"
              value={description}
              aria-label={`Mô tả ${key}`}
              placeholder="Thêm mô tả cho công việc"
              maxLength={10_000}
              onChange={(event) => setDescription(event.target.value)}
              onBlur={() => {
                const next = description.trim();
                if (next === (task.description ?? "")) return;
                updateTask(task.id, { description: next || null });
              }}
            />
          </Field>
        </FieldGroup>

        <Separator />
        <div className="p-4">
          <TaskAttachments projectId={projectId} taskId={task.id} />
        </div>

        <Separator />
        <TaskCollaboration
          projectId={projectId}
          projectKey={projectKey}
          task={task}
        />
        <Separator />
        <TaskComments
          projectId={projectId}
          taskId={task.id}
          membersById={membersById}
        />
      </div>
    </>
  );
}
