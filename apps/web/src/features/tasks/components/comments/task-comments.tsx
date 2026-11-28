import { useState } from "react";
import { Trash2 } from "lucide-react";

import type { UUID } from "@/api/types/common";
import type { Comment } from "@/api/types/tasks";
import type { User } from "@/api/types/users";
import { UserAvatar } from "@/components/common/user-avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/auth-provider";
import {
  useCreateComment,
  useDeleteComment,
  useTaskComments,
  useTaskFeed,
  useUpdateComment,
} from "@/services/collaboration.service";
import { TaskAttachments } from "../task-attachments";
import { activityEntries, eventLabels } from "../../utils/activity";
import { dateText } from "../../utils/task-dates";

export function TaskComments({
  projectId,
  taskId,
  membersById,
}: {
  projectId: UUID;
  taskId: UUID;
  membersById: Map<UUID, User>;
}) {
  const { user } = useAuth();
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [editing, setEditing] = useState<UUID | null>(null);
  const [editBody, setEditBody] = useState("");
  const commentsQuery = useTaskComments(projectId, taskId);
  const feedQuery = useTaskFeed(projectId, taskId);
  const createMutation = useCreateComment(projectId, taskId);
  const editMutation = useUpdateComment(projectId, taskId);
  const deleteMutation = useDeleteComment(projectId, taskId);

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
    createMutation.mutate(
      { body: text, replyToId: replyTo?.id ?? null },
      {
        onSuccess: () => {
          setBody("");
          setReplyTo(null);
        },
      },
    );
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
                            deleteMutation.mutate(comment.id, {
                              onSuccess: () =>
                                setReplyTo((current) =>
                                  current?.id === comment.id ? null : current,
                                ),
                            });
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
                            editMutation.mutate(
                              { commentId: comment.id, body: editBody.trim() },
                              { onSuccess: () => setEditing(null) },
                            )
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
