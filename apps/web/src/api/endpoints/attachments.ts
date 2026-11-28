import { apiUrl, request } from "../client";
import { attachmentPath } from "../paths";
import type { UUID } from "../types/common";
import type { Attachment } from "../types/tasks";

export const listAttachments = (projectId: UUID, taskId: UUID) =>
  request<Attachment[]>(attachmentPath(projectId, taskId));

export const createAttachment = (
  projectId: UUID,
  taskId: UUID,
  file: File,
  commentId?: UUID,
) => {
  const body = new FormData();
  body.append("file", file);
  if (commentId) body.append("comment_id", commentId);
  return request<Attachment>(attachmentPath(projectId, taskId), {
    method: "POST",
    body,
  });
};

export const deleteAttachment = (
  projectId: UUID,
  taskId: UUID,
  attachmentId: UUID,
) =>
  request<void>(
    `${attachmentPath(projectId, taskId)}/${encodeURIComponent(attachmentId)}`,
    { method: "DELETE" },
  );

export const attachmentDownloadUrl = (
  projectId: UUID,
  taskId: UUID,
  attachmentId: UUID,
) =>
  apiUrl(
    `${attachmentPath(projectId, taskId)}/${encodeURIComponent(attachmentId)}/download`,
  );
