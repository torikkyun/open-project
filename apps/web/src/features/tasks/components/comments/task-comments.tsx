import { useState } from "react";

import type { UUID } from "@/api/types/common";
import type { Comment } from "@/api/types/tasks";
import type { User } from "@/api/types/users";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/auth-provider";
import {
  useTaskComments,
  useTaskFeed,
} from "@/services/collaboration.service";
import { activityEntries, eventLabels } from "../../utils/activity";
import { CommentComposer } from "./comment-composer";
import { CommentItem } from "./comment-item";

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
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const commentsQuery = useTaskComments(projectId, taskId);
  const feedQuery = useTaskFeed(projectId, taskId);
  const comments = commentsQuery.data ?? [];
  const error = commentsQuery.error ?? feedQuery.error;
  const entries = activityEntries(comments, feedQuery.data ?? []);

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
            const replyAuthorId = comments.find(
              (item) => item.id === comment.reply_to_id,
            )?.author_id;
            return (
              <CommentItem
                key={comment.id}
                projectId={projectId}
                taskId={taskId}
                comment={comment}
                author={author}
                replyToName={
                  replyAuthorId
                    ? membersById.get(replyAuthorId)?.full_name
                    : undefined
                }
                currentUser={user}
                onReply={() => setReplyTo(comment)}
                onDeleted={() =>
                  setReplyTo((current) =>
                    current?.id === comment.id ? null : current,
                  )
                }
              />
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

      <CommentComposer
        projectId={projectId}
        taskId={taskId}
        membersById={membersById}
        replyTo={replyTo}
        onClearReply={() => setReplyTo(null)}
      />
    </div>
  );
}
