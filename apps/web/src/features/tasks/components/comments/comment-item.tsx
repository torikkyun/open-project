import { useState } from "react";
import { Trash2 } from "lucide-react";

import type { UUID } from "@/api/types/common";
import type { Comment } from "@/api/types/tasks";
import type { User } from "@/api/types/users";
import { UserAvatar } from "@/components/common/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import {
  useDeleteComment,
  useUpdateComment,
} from "@/services/collaboration.service";
import { TaskAttachments } from "../task-attachments";
import { dateText } from "../../utils/task-dates";

export function CommentItem({
  projectId,
  taskId,
  comment,
  author,
  replyToName,
  currentUser,
  onReply,
  onDeleted,
}: {
  projectId: UUID;
  taskId: UUID;
  comment: Comment;
  author: User | undefined;
  replyToName: string | undefined;
  currentUser: User | null;
  onReply: () => void;
  onDeleted: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [editBody, setEditBody] = useState("");
  const updateMutation = useUpdateComment(projectId, taskId);
  const deleteMutation = useDeleteComment(projectId, taskId);
  const canEdit = currentUser?.id === comment.author_id;
  const canDelete = canEdit || currentUser?.role === "admin";

  return (
    <li className="flex gap-2">
      <UserAvatar user={author} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-medium">{author?.full_name ?? "Không rõ"}</span>
          <span className="text-xs text-muted-foreground">
            {dateText(comment.created_at)}
          </span>
          {canDelete && (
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
                  deleteMutation.mutate(comment.id, { onSuccess: onDeleted });
              }}
            >
              <Trash2 />
            </Button>
          )}
        </div>
        {replyToName && (
          <p className="text-xs text-muted-foreground">Trả lời {replyToName}</p>
        )}
        {editing ? (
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
                disabled={!editBody.trim() || updateMutation.isPending}
                onClick={() =>
                  updateMutation.mutate(
                    { commentId: comment.id, body: editBody.trim() },
                    { onSuccess: () => setEditing(false) },
                  )
                }
              >
                Lưu
              </Button>
              <Button variant="outline" onClick={() => setEditing(false)}>
                Hủy
              </Button>
            </div>
          </FieldGroup>
        ) : (
          <p className="text-sm whitespace-pre-wrap">
            {comment.body
              .split(/(@\[[^\]]+\]\([0-9a-fA-F-]{36}\))/g)
              .map((part, index) => {
                const match = /^@\[(.*?)\]\([0-9a-fA-F-]{36}\)$/.exec(part);
                return match ? (
                  <span key={index} className="font-medium text-primary">
                    @{match[1]}
                  </span>
                ) : (
                  part
                );
              })}
          </p>
        )}
        {(updateMutation.error || deleteMutation.error) && (
          <p role="alert" className="text-sm text-destructive">
            {(updateMutation.error ?? deleteMutation.error)?.message}
          </p>
        )}
        <div className="flex gap-2">
          {!comment.reply_to_id && (
            <Button variant="ghost" size="sm" onClick={onReply}>
              Trả lời
            </Button>
          )}
          {canEdit && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditing(true);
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
}
