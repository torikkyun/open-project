import { jsonBody, request } from "../client";
import { taskPath } from "../paths";
import type { UUID } from "../types/common";
import type { Comment, CommentCreate } from "../types/tasks";

export const listComments = (projectId: UUID, taskId: UUID) =>
  request<Comment[]>(`${taskPath(projectId, taskId)}/comments`);

export const createComment = (
  projectId: UUID,
  taskId: UUID,
  body: CommentCreate,
) =>
  request<Comment>(
    `${taskPath(projectId, taskId)}/comments`,
    jsonBody("POST", body),
  );

export const updateComment = (
  projectId: UUID,
  taskId: UUID,
  commentId: UUID,
  body: string,
) =>
  request<Comment>(
    `${taskPath(projectId, taskId)}/comments/${encodeURIComponent(commentId)}`,
    jsonBody("PATCH", { body }),
  );

export const deleteComment = (
  projectId: UUID,
  taskId: UUID,
  commentId: UUID,
) =>
  request<void>(
    `${taskPath(projectId, taskId)}/comments/${encodeURIComponent(commentId)}`,
    { method: "DELETE" },
  );
