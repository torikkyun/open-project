import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import type { Comment, Task, TaskUpdate } from "@/api/types/tasks";
import type { TaskPriority, UUID } from "@/api/types/common";
import type { User } from "@/api/types/users";
import { listStatuses } from "@/api/endpoints/statuses";
import { archiveTask } from "@/api/endpoints/tasks";
import { createComment, deleteComment, listComments, updateComment } from "@/api/endpoints/comments";
import { listFeed } from "@/api/endpoints/feed";
import { useAuth } from "@/context/auth-provider";
import { UserAvatar } from "@/components/common/user-avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroupAddon } from "@/components/ui/input-group";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { priorities, statusQueryKey } from "../constants/task";
import { projectKeyPrefix } from "../utils/task";
import { dateInputValue, dateValue } from "../utils/task-list";
import { TaskAttachments } from "./task-attachments";
import { activityEntries, eventLabels } from "../utils/activity";
import { TaskCollaboration } from "./task-collaboration";

export function TaskKeyButton({
  label,
  onOpen,
}: {
  label: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="shrink-0 whitespace-nowrap font-mono text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground"
    >
      {label}
    </button>
  );
}

function dateText(value: string) {
  return new Date(value).toLocaleDateString("vi-VN");
}

function MemberCombobox({
  label,
  value,
  members,
  membersById,
  clearable,
  onChange,
}: {
  label: string;
  value: string;
  members: User[];
  membersById: Map<UUID, User>;
  clearable?: boolean;
  onChange: (memberId: string) => void;
}) {
  const memberIds = useMemo(
    () => members.map((member) => member.id),
    [members],
  );

  return (
    <Combobox
      items={clearable ? ["", ...memberIds] : memberIds}
      value={value}
      itemToStringLabel={(id) =>
        membersById.get(id)?.full_name ?? (clearable ? "Chưa phân công" : "")
      }
      autoHighlight
      onValueChange={(memberId) => onChange(memberId ?? "")}
    >
      <ComboboxInput
        aria-label={label}
        placeholder={clearable ? "Chưa phân công" : "Chọn người báo cáo"}
        className="w-full min-w-0 sm:max-w-64"
        showClear={clearable}
      >
        <InputGroupAddon align="inline-start">
          <UserAvatar user={value ? membersById.get(value) : null} />
        </InputGroupAddon>
      </ComboboxInput>
      <ComboboxContent>
        <ComboboxEmpty>Không tìm thấy người phù hợp.</ComboboxEmpty>
        <ComboboxList>
          {clearable && <ComboboxItem value="">Chưa phân công</ComboboxItem>}
          {members.map((member) => (
            <ComboboxItem key={member.id} value={member.id}>
              <UserAvatar user={member} />
              {member.full_name}
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

function TaskDetail({
  projectId,
  projectKey,
  task,
  parentTask,
  members,
  membersById,
  updateTask,
  error,
}: {
  projectId: UUID;
  projectKey: string;
  task: Task;
  parentTask: Task | null;
  members: User[];
  membersById: Map<UUID, User>;
  updateTask: (taskId: UUID, changes: TaskUpdate) => void;
  error?: Error | null;
}) {
  const statusesQuery = useQuery({
    queryKey: statusQueryKey(projectId),
    queryFn: () => listStatuses(projectId),
  });
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const prefix = projectKeyPrefix(projectKey).toUpperCase();
  const key = `${prefix}-${task.task_number}`;
  const creator = membersById.get(task.created_by);
  const queryClient = useQueryClient();
  const archiveMutation = useMutation({
    mutationFn: () => archiveTask(projectId, task.id, !task.archived_at),
    onSuccess: (updated) => {
      queryClient.setQueryData(["task", projectId, task.id], updated);
      void queryClient.invalidateQueries({
        queryKey: ["project-tasks", projectId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["project-archived-tasks", projectId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["project-filtered-tasks", projectId],
      });
      void queryClient.invalidateQueries({ queryKey: ["my-tasks"] });
      void queryClient.invalidateQueries({
        queryKey: ["task-collaboration", projectId, task.id],
      });
    },
  });

  return (
    <>
      <SheetHeader className="gap-3 border-b">
        <SheetTitle className="font-mono text-primary">{key}</SheetTitle>
        <SheetDescription className="sr-only">
          Chi tiết công việc {key}
        </SheetDescription>
        <Input
          value={title}
          aria-label={`Tiêu đề ${key}`}
          maxLength={200}
          className="h-8 border-transparent bg-transparent px-1 text-base font-medium shadow-none hover:border-input focus-visible:border-ring"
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
            onClick={() => archiveMutation.mutate()}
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

function TaskComments({
  projectId,
  taskId,
  membersById,
}: {
  projectId: UUID;
  taskId: UUID;
  membersById: Map<UUID, User>;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [editing, setEditing] = useState<UUID | null>(null);
  const [editBody, setEditBody] = useState("");
  const queryKey = ["task-comments", projectId, taskId];
  const commentsQuery = useQuery({
    queryKey,
    queryFn: () => listComments(projectId, taskId),
  });
  const feedQuery = useQuery({
    queryKey: ["task-collaboration", projectId, taskId, "feed"],
    queryFn: () => listFeed(projectId, taskId),
  });
  const createMutation = useMutation({
    mutationFn: (text: string) =>
      createComment(projectId, taskId, {
        body: text,
        reply_to_id: replyTo?.id ?? null,
      }),
    onSuccess: (comment) => {
      queryClient.setQueryData<Comment[]>(queryKey, (comments) => [
        ...(comments ?? []),
        comment,
      ]);
      setBody("");
      setReplyTo(null);
      void queryClient.invalidateQueries({
        queryKey: ["task-collaboration", projectId, taskId],
      });
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["notification-count"] });
    },
  });
  const editMutation = useMutation({
    mutationFn: ({ id, text }: { id: UUID; text: string }) =>
      updateComment(projectId, taskId, id, text),
    onSuccess: () => {
      setEditing(null);
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({
        queryKey: ["task-collaboration", projectId, taskId],
      });
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (commentId: UUID) =>
      deleteComment(projectId, taskId, commentId),
    onSuccess: (_result, commentId) => {
      queryClient.setQueryData<Comment[]>(queryKey, (comments) =>
        comments?.filter(
          (comment) =>
            comment.id !== commentId && comment.reply_to_id !== commentId,
        ),
      );
      setReplyTo((current) => (current?.id === commentId ? null : current));
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({
        queryKey: ["task-collaboration", projectId, taskId],
      });
    },
  });

  const comments = commentsQuery.data ?? [];
  const error =
    createMutation.error ??
    deleteMutation.error ??
    editMutation.error ??
    commentsQuery.error ??
    feedQuery.error;
  const entries = activityEntries(comments, feedQuery.data ?? []);

  function submit() {
    const text = body.trim();
    if (!text || createMutation.isPending) return;
    createMutation.mutate(text);
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-medium">Hoạt động và bình luận</h3>
        <Badge variant="secondary" className="tabular-nums">
          {comments.length}
        </Badge>
      </div>

      {feedQuery.data?.length === 200 && (
        <p className="text-xs text-muted-foreground">
          Chỉ hiển thị hoạt động trong 200 sự kiện và bình luận gần nhất; các
          bình luận cũ vẫn được hiển thị.
        </p>
      )}
      {commentsQuery.isPending || feedQuery.isPending ? (
        <p className="text-sm text-muted-foreground">Đang tải hoạt động...</p>
      ) : entries.length ? (
        <ul className="flex flex-col gap-3">
          {entries.map((entry) => {
            if (entry.type === "event") {
              return (
                <li
                  key={`event-${entry.id}`}
                  className="text-sm text-muted-foreground"
                >
                  <strong className="text-foreground">
                    {entry.event.actor.full_name}
                  </strong>{" "}
                  {eventLabels[entry.event.kind] ?? entry.event.kind} ·{" "}
                  {new Date(entry.createdAt).toLocaleString("vi-VN")}
                </li>
              );
            }
            const comment = entry.comment;
            const author =
              membersById.get(comment.author_id) ??
              feedQuery.data?.find(
                (item) => item.type === "comment" && item.id === comment.id,
              )?.actor;
            return (
              <li key={`comment-${comment.id}`} className="flex gap-2">
                <UserAvatar user={author} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium">
                      {author?.full_name ?? "Không rõ"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {dateText(comment.created_at)}
                    </span>
                    {(user?.id === comment.author_id ||
                      user?.role === "admin") && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        className="ml-auto"
                        disabled={deleteMutation.isPending}
                        aria-label="Xóa bình luận"
                        onClick={() => {
                          if (
                            window.confirm(
                              "Xóa bình luận này, các câu trả lời và tệp đính kèm liên quan?",
                            )
                          )
                            deleteMutation.mutate(comment.id);
                        }}
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                  {comment.reply_to_id && (
                    <p className="text-xs text-muted-foreground">
                      Trả lời{" "}
                      {membersById.get(
                        comments.find((item) => item.id === comment.reply_to_id)
                          ?.author_id ?? "",
                      )?.full_name ?? "bình luận"}
                    </p>
                  )}
                  {editing === comment.id ? (
                    <FieldGroup>
                      <Field>
                        <FieldLabel htmlFor={`edit-${comment.id}`}>
                          Sửa bình luận
                        </FieldLabel>
                        <Textarea
                          id={`edit-${comment.id}`}
                          value={editBody}
                          maxLength={10000}
                          onChange={(event) => setEditBody(event.target.value)}
                        />
                      </Field>
                      <div className="flex gap-2">
                        <Button
                          disabled={!editBody.trim() || editMutation.isPending}
                          onClick={() =>
                            editMutation.mutate({
                              id: comment.id,
                              text: editBody.trim(),
                            })
                          }
                        >
                          Lưu
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setEditing(null)}
                        >
                          Hủy
                        </Button>
                      </div>
                    </FieldGroup>
                  ) : (
                    <p className="text-sm whitespace-pre-wrap">
                      {comment.body
                        .split(/(@\[[^\]]+\]\([0-9a-fA-F-]{36}\))/g)
                        .map((part, index) => {
                          const match = /^@\[(.*?)\]\([0-9a-fA-F-]{36}\)$/.exec(
                            part,
                          );
                          return match ? (
                            <span
                              key={index}
                              className="font-medium text-primary"
                            >
                              @{match[1]}
                            </span>
                          ) : (
                            part
                          );
                        })}
                    </p>
                  )}
                  <div className="flex gap-2">
                    {!comment.reply_to_id && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setReplyTo(comment)}
                      >
                        Trả lời
                      </Button>
                    )}
                    {user?.id === comment.author_id && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditing(comment.id);
                          setEditBody(comment.body);
                        }}
                      >
                        Sửa
                      </Button>
                    )}
                  </div>
                  <TaskAttachments
                    projectId={projectId}
                    taskId={taskId}
                    commentId={comment.id}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Chưa có hoạt động.</p>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      <FieldGroup className="gap-2">
        {replyTo && (
          <p className="text-sm">
            Trả lời{" "}
            {membersById.get(replyTo.author_id)?.full_name ?? "bình luận"}{" "}
            <Button variant="ghost" size="sm" onClick={() => setReplyTo(null)}>
              Hủy
            </Button>
          </p>
        )}
        <Field>
          <FieldLabel htmlFor="mention-member">Nhắc đến thành viên</FieldLabel>
          <NativeSelect
            id="mention-member"
            value=""
            onChange={(event) => {
              const member = membersById.get(event.target.value);
              if (member)
                setBody(
                  (current) =>
                    `${current}${current && !current.endsWith(" ") ? " " : ""}@[${member.full_name}](${member.id}) `,
                );
            }}
          >
            <NativeSelectOption value="">Chọn thành viên</NativeSelectOption>
            {[...membersById.values()].map((member) => (
              <NativeSelectOption key={member.id} value={member.id}>
                {member.full_name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="task-comment-body" className="sr-only">
            Nội dung bình luận
          </FieldLabel>
          <Textarea
            id="task-comment-body"
            value={body}
            aria-label="Nội dung bình luận"
            placeholder="Viết bình luận, nhấn Enter để gửi"
            maxLength={10_000}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
          />
        </Field>
        <Button
          type="button"
          size="sm"
          className="self-end"
          disabled={!body.trim() || createMutation.isPending}
          onClick={submit}
        >
          {createMutation.isPending ? "Đang gửi..." : "Gửi bình luận"}
        </Button>
      </FieldGroup>
    </div>
  );
}

export function TaskDetailSheet({
  projectId,
  projectKey,
  task,
  parentTask,
  members,
  membersById,
  updateTask,
  onClose,
  error,
}: {
  projectId: UUID;
  projectKey: string;
  task: Task | null;
  parentTask: Task | null;
  members: User[];
  membersById: Map<UUID, User>;
  updateTask: (taskId: UUID, changes: TaskUpdate) => void;
  onClose: () => void;
  error?: Error | null;
}) {
  return (
    <Sheet
      open={task !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
      >
        {task && (
          <TaskDetail
            key={task.id}
            projectId={projectId}
            projectKey={projectKey}
            task={task}
            parentTask={parentTask}
            members={members}
            membersById={membersById}
            updateTask={updateTask}
            error={error}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
