import { jsonBody, request } from "../client";
import { taskPath } from "../paths";
import type { UUID } from "../types/common";
import type { LinkKind, TaskLink } from "../types/tasks";

export const listLinks = (projectId: UUID, taskId: UUID) =>
  request<TaskLink[]>(`${taskPath(projectId, taskId)}/links`);

export const createLink = (
  projectId: UUID,
  taskId: UUID,
  targetTaskId: UUID,
  kind: LinkKind,
) =>
  request<TaskLink>(
    `${taskPath(projectId, taskId)}/links`,
    jsonBody("POST", { target_task_id: targetTaskId, kind }),
  );

export const deleteLink = (projectId: UUID, taskId: UUID, id: UUID) =>
  request<void>(
    `${taskPath(projectId, taskId)}/links/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
