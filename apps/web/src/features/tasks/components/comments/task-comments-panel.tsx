import { useState } from "react";

import type { UUID } from "@/api/types/common";
import type { Comment, TaskFeedItem } from "@/api/types/tasks";
import type { User } from "@/api/types/users";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/auth-provider";
import { CommentComposer } from "./comment-composer";
import { CommentItem } from "./comment-item";

export function TaskCommentsPanel({
  projectId,
  taskId,
  membersById,
  comments,
  feed,
  pending,
  error,
}: {
  projectId: UUID;
  taskId: UUID;
  membersById: Map<UUID, User>;
  comments: Comment[];
  feed: TaskFeedItem[];
  pending: boolean;
  error: Error | null;
}) {
  const { user } = useAuth();
  const [replyTo, setReplyTo] = useState<Comment | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-compact font-medium">Trao đổi</h3>
        <Badge variant="secondary" className="tabular-nums">
          {comments.length}
        </Badge>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {pending ? (
        <p className="text-sm text-muted-foreground">Đang tải bình luận...</p>
      ) : comments.length ? (
        <ul className="flex flex-col gap-3">
          {comments.map((comment) => {
            const author =
              membersById.get(comment.author_id) ??
              feed.find(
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
        <p className="text-sm text-muted-foreground">Chưa có bình luận.</p>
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
