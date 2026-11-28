import { jsonBody, request } from "../client";
import { taskPath } from "../paths";
import type { UUID } from "../types/common";
import type { Watcher } from "../types/tasks";

export const listWatchers = (projectId: UUID, taskId: UUID) =>
  request<Watcher[]>(`${taskPath(projectId, taskId)}/watchers`);

export const updateWatcher = (
  projectId: UUID,
  taskId: UUID,
  subscribed: boolean,
) =>
  request<Watcher>(
    `${taskPath(projectId, taskId)}/watchers/me`,
    jsonBody("PUT", { subscribed }),
  );
