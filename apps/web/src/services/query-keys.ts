import type { UUID } from "@/api/types/common";
import type { ViewFilters } from "@/api/types/projects";

type TaskWindow = number | "all";

// Every query key of the app. A key is a stable tuple; the project/task id
// scopes it. Invalidate at the shortest prefix to refresh every variant (e.g.
// `qk.filteredTasks(projectId)` covers every filter window of a project).
export const qk = {
  currentUser: ["auth", "currentUser"] as const,
  projects: ["projects"] as const,
  users: ["users"] as const,
  apiTokens: ["api-tokens"] as const,
  myTasks: ["my-tasks"] as const,

  members: (projectId: UUID) => ["project-members", projectId] as const,
  memberCandidates: (projectId: UUID) =>
    ["project-member-candidates", projectId] as const,
  statuses: (projectId: UUID) => ["project-statuses", projectId] as const,
  labels: (projectId: UUID) => ["project-labels", projectId] as const,
  views: (projectId: UUID) => ["project-views", projectId] as const,

  tasks: (projectId: UUID) => ["project-tasks", projectId] as const,
  // Called with only the project id to get the invalidation prefix.
  filteredTasks: (
    projectId: UUID,
    filters?: ViewFilters,
    window?: TaskWindow,
  ) =>
    filters === undefined && window === undefined
      ? (["project-filtered-tasks", projectId] as const)
      : (["project-filtered-tasks", projectId, filters, window] as const),
  archivedTasks: (projectId: UUID) =>
    ["project-archived-tasks", projectId] as const,
  // One column of the board: one status, one filter set, one page size. Called
  // with only the project id to get the invalidation prefix.
  boardColumn: (
    projectId: UUID,
    statusId?: UUID,
    filters?: { q?: string; unassigned?: boolean; assigneeId?: UUID | null },
    limit?: number,
  ) =>
    statusId === undefined
      ? (["project-board-column", projectId] as const)
      : ([
          "project-board-column",
          projectId,
          statusId,
          filters ?? null,
          limit ?? null,
        ] as const),

  task: (projectId: UUID, taskId: UUID) =>
    ["task", projectId, taskId] as const,
  collaboration: (projectId: UUID, taskId: UUID) =>
    ["task-collaboration", projectId, taskId] as const,
  comments: (projectId: UUID, taskId: UUID) =>
    ["task-comments", projectId, taskId] as const,
  feed: (projectId: UUID, taskId: UUID) =>
    ["task-collaboration", projectId, taskId, "feed"] as const,
  checklists: (projectId: UUID, taskId: UUID) =>
    ["task-collaboration", projectId, taskId, "checklists"] as const,
  taskLinks: (projectId: UUID, taskId: UUID) =>
    ["task-collaboration", projectId, taskId, "links"] as const,
  taskWatchers: (projectId: UUID, taskId: UUID) =>
    ["task-collaboration", projectId, taskId, "watchers"] as const,
  attachments: (projectId: UUID, taskId: UUID) =>
    ["task-attachments", projectId, taskId] as const,

  notifications: (userId?: UUID) =>
    userId ? (["notifications", userId] as const) : (["notifications"] as const),
  notificationPage: (userId: UUID | undefined, offset: number, unreadOnly: boolean) =>
    ["notifications", userId, offset, unreadOnly] as const,
  notificationCount: (userId?: UUID) =>
    userId
      ? (["notification-count", userId] as const)
      : (["notification-count"] as const),
};
