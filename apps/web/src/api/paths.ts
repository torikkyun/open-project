import type { UUID } from "./types/common";

const encoded = (value: UUID) => encodeURIComponent(value);

export const projectPath = (projectId: UUID) => `/projects/${encoded(projectId)}`;

export const taskPath = (projectId: UUID, taskId: UUID) =>
  `${projectPath(projectId)}/tasks/${encoded(taskId)}`;

export const attachmentPath = (projectId: UUID, taskId: UUID) =>
  `${taskPath(projectId, taskId)}/attachments`;
