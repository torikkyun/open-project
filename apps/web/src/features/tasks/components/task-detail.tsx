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
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Separator } from "@/components/ui/separator";
import {
  SheetHeader,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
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
  const key = `${prefix}-${task.task_number}`;
  const creator = membersById.get(task.created_by);
  const archiveMutation = useArchiveTask(projectId);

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
            Công việc cha: {prefix}-{parentTask.task_number} {parentTask.title}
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
              membersById={membersById}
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
              membersById={membersById}
              onChange={(reporterId) => {
                if (reporterId) {
                  updateTask(task.id, { reporter_id: reporterId });
                }
              }}
            />
          </Field>

          <Field orientation="responsive">
            <FieldLabel htmlFor="task-detail-status">Trạng thái</FieldLabel>
            <NativeSelect
              id="task-detail-status"
              value={task.status_id}
              className="min-w-0 sm:max-w-64"
              onChange={(event) =>
                updateTask(task.id, {
                  status_id: event.target.value,
                })
              }
            >
              {(statusesQuery.data ?? []).map((item) => (
                <NativeSelectOption key={item.id} value={item.id}>
                  {item.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>

          <Field orientation="responsive">
            <FieldLabel htmlFor="task-detail-priority">Độ ưu tiên</FieldLabel>
            <NativeSelect
              id="task-detail-priority"
              value={task.priority}
              className="min-w-0 sm:max-w-64"
              onChange={(event) =>
                updateTask(task.id, {
                  priority: event.target.value as TaskPriority,
                })
              }
            >
              {priorities.map((item) => (
                <NativeSelectOption key={item.value} value={item.value}>
                  {item.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>

          <Field orientation="responsive">
            <FieldLabel htmlFor="task-detail-start">Ngày bắt đầu</FieldLabel>
            <Input
              id="task-detail-start"
              type="date"
              value={dateInputValue(task.start_at)}
              className="min-w-0 sm:max-w-64"
              onChange={(event) =>
                updateTask(task.id, { start_at: dateValue(event.target.value) })
              }
            />
          </Field>

          <Field orientation="responsive">
            <FieldLabel htmlFor="task-detail-due">Hạn chót</FieldLabel>
            <Input
              id="task-detail-due"
              type="date"
              value={dateInputValue(task.due_at)}
              max={parentTask ? dateInputValue(parentTask.due_at) : undefined}
              className="min-w-0 sm:max-w-64"
              onChange={(event) =>
                updateTask(task.id, { due_at: dateValue(event.target.value) })
              }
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
        <TaskCollaboration projectId={projectId} task={task} />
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
