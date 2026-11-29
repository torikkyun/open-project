import type { QueryClient } from "@tanstack/react-query";

import type { UUID } from "@/api/types/common";
import { qk } from "./query-keys";

// A task write changes the project's task lists, the archive and "my tasks".
export function invalidateProjectTaskLists(
  client: QueryClient,
  projectId: UUID,
) {
  return Promise.all([
    client.invalidateQueries({ queryKey: qk.tasks(projectId) }),
    client.invalidateQueries({ queryKey: qk.filteredTasks(projectId) }),
    client.invalidateQueries({ queryKey: qk.archivedTasks(projectId) }),
    client.invalidateQueries({ queryKey: qk.boardColumn(projectId) }),
    client.invalidateQueries({ queryKey: qk.myTasks }),
  ]);
}

// One task write: everything a task list cares about, plus the task and its
// collaboration panel.
export function invalidateTaskViews(
  client: QueryClient,
  projectId: UUID,
  taskId?: UUID,
) {
  return Promise.all([
    ...(taskId
      ? [
          client.invalidateQueries({ queryKey: qk.task(projectId, taskId) }),
          client.invalidateQueries({
            queryKey: qk.collaboration(projectId, taskId),
          }),
        ]
      : []),
    invalidateProjectTaskLists(client, projectId),
  ]);
}

export function invalidateNotifications(client: QueryClient, userId?: UUID) {
  return Promise.all([
    client.invalidateQueries({ queryKey: qk.notifications(userId) }),
    client.invalidateQueries({ queryKey: qk.notificationCount(userId) }),
  ]);
}
