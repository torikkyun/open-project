import { request } from "../client";
import { taskPath } from "../paths";
import type { UUID } from "../types/common";
import type { TaskFeedItem } from "../types/tasks";

export const listFeed = (projectId: UUID, taskId: UUID) =>
  request<TaskFeedItem[]>(`${taskPath(projectId, taskId)}/feed`);
