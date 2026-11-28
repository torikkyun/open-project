import type {
  ApiToken,
  ApiTokenCreate,
  ApiTokenCreated,
  Attachment,
  Comment,
  CommentCreate,
  Checklist,
  ChecklistItem,
  Label,
  LinkKind,
  MyTask,
  Notification,
  Project,
  ProjectStatus,
  ProjectView,
  ProjectCreate,
  ProjectUpdate,
  Task,
  TaskCreate,
  TaskReorder,
  TaskUpdate,
  TaskFeedItem,
  TaskLink,
  User,
  UserCreate,
  UserInvite,
  UserUpdate,
  UUID,
  Watcher,
  ViewFilters,
} from "./contract";
import { apiUrl, request } from "./client";

const jsonBody = (method: string, body?: unknown): RequestInit => ({
  method,
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

const attachmentPath = (projectId: UUID, taskId: UUID) =>
  `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/attachments`;
const projectPath = (projectId: UUID) =>
  `/projects/${encodeURIComponent(projectId)}`;
const taskPath = (projectId: UUID, taskId: UUID) =>
  `${projectPath(projectId)}/tasks/${encodeURIComponent(taskId)}`;

const listTasks = (
  projectId: UUID,
  options: {
    statusId?: UUID;
    assigneeId?: UUID;
    includeArchived?: boolean;
    filters?: ViewFilters;
    offset?: number;
    limit?: number;
  } = {},
) => {
  const query = new URLSearchParams({
    offset: String(options.offset ?? 0),
    limit: String(options.limit ?? 100),
  });
  if (options.statusId) query.set("status_id", options.statusId);
  if (options.assigneeId) query.set("assignee_id", options.assigneeId);
  if (options.includeArchived) query.set("include_archived", "true");
  const filters = options.filters;
  if (filters) {
    if (filters.q) query.set("q", filters.q);
    for (const id of filters.status_ids ?? []) query.append("status_id", id);
    for (const id of filters.label_ids ?? []) query.append("label_id", id);
    for (const id of filters.assignee_ids ?? [])
      query.append("assignee_id", id);
    for (const priority of filters.priorities ?? [])
      query.append("priority", priority);
    if (filters.unassigned) query.set("unassigned", "true");
    if (filters.include_archived) query.set("include_archived", "true");
    if (filters.due) query.set("due", filters.due);
    if (filters.due_from) query.set("due_from", filters.due_from);
    if (filters.due_to) query.set("due_to", filters.due_to);
  }
  return request<Task[]>(
    `/projects/${encodeURIComponent(projectId)}/tasks?${query.toString()}`,
  );
};

const listAllTasks = async (
  projectId: UUID,
  includeArchived = false,
  filters?: ViewFilters,
): Promise<Task[]> => {
  const tasks: Task[] = [];
  const limit = 100;
  for (let offset = 0; ; offset += limit) {
    const page = await listTasks(projectId, {
      offset,
      limit,
      includeArchived,
      filters,
    });
    tasks.push(...page);
    if (page.length < limit) return tasks;
  }
};

export const api = {
  login: (email: string, password: string) =>
    request<void>("/auth/login", jsonBody("POST", { email, password }), false),
  refresh: () => request<void>("/auth/refresh", { method: "POST" }, false),
  logout: () => request<void>("/auth/logout", { method: "POST" }, false),
  requestPasswordReset: (email: string) =>
    request<void>("/auth/password-reset", jsonBody("POST", { email }), false),
  confirmPasswordReset: (token: string, password: string) =>
    request<void>(
      "/auth/password-reset/confirm",
      jsonBody("POST", { token, password }),
      false,
    ),
  currentUser: () => request<User>("/users/me"),
  updateProfile: (fullName?: string, file?: File) => {
    const body = new FormData();
    if (fullName !== undefined) body.append("full_name", fullName);
    if (file) body.append("avatar", file);
    return request<User>("/users/me", { method: "PATCH", body });
  },
  updateAvatar: (file: File) => api.updateProfile(undefined, file),
  listUsers: () => request<User[]>("/users"),
  createUser: (body: UserCreate) =>
    request<UserInvite>("/users", jsonBody("POST", body)),
  updateUser: (userId: UUID, body: UserUpdate) =>
    request<User>(
      `/users/admin/${encodeURIComponent(userId)}`,
      jsonBody("PATCH", body),
    ),
  deleteUser: (userId: UUID) =>
    request<void>(`/users/admin/${encodeURIComponent(userId)}`, {
      method: "DELETE",
    }),

  listApiTokens: () => request<ApiToken[]>("/users/me/api-tokens"),
  createApiToken: (body: ApiTokenCreate) =>
    request<ApiTokenCreated>("/users/me/api-tokens", jsonBody("POST", body)),
  deleteApiToken: (tokenId: UUID) =>
    request<void>(`/users/me/api-tokens/${encodeURIComponent(tokenId)}`, {
      method: "DELETE",
    }),

  listNotifications: (offset = 0, unreadOnly = false) => {
    const query = new URLSearchParams({
      offset: String(offset),
      limit: "50",
      unread_only: String(unreadOnly),
    });
    return request<Notification[]>(`/notifications?${query}`);
  },
  unreadNotificationCount: () =>
    request<{ count: number }>("/notifications/unread-count"),
  markNotificationRead: (notificationId: UUID) =>
    request<void>(`/notifications/${encodeURIComponent(notificationId)}/read`, {
      method: "POST",
    }),
  markAllNotificationsRead: () =>
    request<void>("/notifications/read-all", { method: "POST" }),

  listProjects: () => request<Project[]>("/projects"),
  createProject: (body: ProjectCreate) =>
    request<Project>("/projects", jsonBody("POST", body)),
  updateProject: (projectId: UUID, body: ProjectUpdate) =>
    request<Project>(
      `/projects/${encodeURIComponent(projectId)}`,
      jsonBody("PATCH", body),
    ),
  deleteProject: (projectId: UUID) =>
    request<void>(`/projects/${encodeURIComponent(projectId)}`, {
      method: "DELETE",
    }),
  listMembers: (projectId: UUID) =>
    request<User[]>(`/projects/${encodeURIComponent(projectId)}/members`),
  listStatuses: (projectId: UUID) =>
    request<ProjectStatus[]>(
      `/projects/${encodeURIComponent(projectId)}/statuses`,
    ),
  listLabels: (projectId: UUID) =>
    request<Label[]>(`${projectPath(projectId)}/labels`),
  listViews: (projectId: UUID) =>
    request<ProjectView[]>(`${projectPath(projectId)}/views`),
  createView: (
    projectId: UUID,
    body: Pick<ProjectView, "name" | "view_type" | "filters" | "is_private">,
  ) =>
    request<ProjectView>(
      `${projectPath(projectId)}/views`,
      jsonBody("POST", body),
    ),
  updateView: (
    projectId: UUID,
    id: UUID,
    body: Partial<
      Pick<ProjectView, "name" | "view_type" | "filters" | "position">
    >,
  ) =>
    request<ProjectView>(
      `${projectPath(projectId)}/views/${encodeURIComponent(id)}`,
      jsonBody("PATCH", body),
    ),
  deleteView: (projectId: UUID, id: UUID) =>
    request<void>(`${projectPath(projectId)}/views/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  createLabel: (projectId: UUID, body: Pick<Label, "name" | "color">) =>
    request<Label>(`${projectPath(projectId)}/labels`, jsonBody("POST", body)),
  updateLabel: (
    projectId: UUID,
    id: UUID,
    body: Partial<Pick<Label, "name" | "color">>,
  ) =>
    request<Label>(
      `${projectPath(projectId)}/labels/${encodeURIComponent(id)}`,
      jsonBody("PATCH", body),
    ),
  deleteLabel: (projectId: UUID, id: UUID) =>
    request<void>(
      `${projectPath(projectId)}/labels/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    ),
  createStatus: (
    projectId: UUID,
    body: Pick<ProjectStatus, "name" | "color" | "category">,
  ) =>
    request<ProjectStatus>(
      `${projectPath(projectId)}/statuses`,
      jsonBody("POST", body),
    ),
  updateStatus: (
    projectId: UUID,
    id: UUID,
    body: Partial<
      Pick<ProjectStatus, "name" | "color" | "category" | "position">
    >,
  ) =>
    request<ProjectStatus>(
      `${projectPath(projectId)}/statuses/${encodeURIComponent(id)}`,
      jsonBody("PATCH", body),
    ),
  deleteStatus: (projectId: UUID, id: UUID, moveTo?: UUID) =>
    request<void>(
      `${projectPath(projectId)}/statuses/${encodeURIComponent(id)}${moveTo ? `?${new URLSearchParams({ move_to_status_id: moveTo })}` : ""}`,
      { method: "DELETE" },
    ),
  reorderStatuses: (projectId: UUID, ordered_ids: UUID[]) =>
    request<void>(
      `${projectPath(projectId)}/statuses/reorder`,
      jsonBody("POST", { ordered_ids }),
    ),
  listMemberCandidates: (projectId: UUID) =>
    request<User[]>(
      `/projects/${encodeURIComponent(projectId)}/members/candidates`,
    ),
  addMember: (projectId: UUID, userId: UUID) =>
    request<void>(
      `/projects/${encodeURIComponent(projectId)}/members`,
      jsonBody("POST", { user_id: userId }),
    ),
  removeMember: (projectId: UUID, userId: UUID) =>
    request<void>(
      `/projects/${encodeURIComponent(projectId)}/members/${encodeURIComponent(userId)}`,
      { method: "DELETE" },
    ),

  listTasks,
  listAllTasks,
  listMyTasks: (limit = 100) => request<MyTask[]>(`/tasks/mine?limit=${limit}`),
  getTask: (projectId: UUID, taskId: UUID) =>
    request<Task>(taskPath(projectId, taskId)),
  archiveTask: (projectId: UUID, taskId: UUID, archived: boolean) =>
    request<Task>(
      `${taskPath(projectId, taskId)}/${archived ? "archive" : "unarchive"}`,
      { method: "POST" },
    ),
  listChecklists: (projectId: UUID, taskId: UUID) =>
    request<Checklist[]>(`${taskPath(projectId, taskId)}/checklists`),
  createChecklist: (projectId: UUID, taskId: UUID, title: string) =>
    request<Checklist>(
      `${taskPath(projectId, taskId)}/checklists`,
      jsonBody("POST", { title }),
    ),
  updateChecklist: (projectId: UUID, taskId: UUID, id: UUID, title: string) =>
    request<Checklist>(
      `${taskPath(projectId, taskId)}/checklists/${encodeURIComponent(id)}`,
      jsonBody("PATCH", { title }),
    ),
  deleteChecklist: (projectId: UUID, taskId: UUID, id: UUID) =>
    request<void>(
      `${taskPath(projectId, taskId)}/checklists/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    ),
  createChecklistItem: (
    projectId: UUID,
    taskId: UUID,
    id: UUID,
    content: string,
  ) =>
    request<ChecklistItem>(
      `${taskPath(projectId, taskId)}/checklists/${encodeURIComponent(id)}/items`,
      jsonBody("POST", { content }),
    ),
  updateChecklistItem: (
    projectId: UUID,
    taskId: UUID,
    id: UUID,
    itemId: UUID,
    body: Partial<Pick<ChecklistItem, "content" | "done" | "position">>,
  ) =>
    request<ChecklistItem>(
      `${taskPath(projectId, taskId)}/checklists/${encodeURIComponent(id)}/items/${encodeURIComponent(itemId)}`,
      jsonBody("PATCH", body),
    ),
  deleteChecklistItem: (
    projectId: UUID,
    taskId: UUID,
    id: UUID,
    itemId: UUID,
  ) =>
    request<void>(
      `${taskPath(projectId, taskId)}/checklists/${encodeURIComponent(id)}/items/${encodeURIComponent(itemId)}`,
      { method: "DELETE" },
    ),
  listLinks: (projectId: UUID, taskId: UUID) =>
    request<TaskLink[]>(`${taskPath(projectId, taskId)}/links`),
  createLink: (
    projectId: UUID,
    taskId: UUID,
    target_task_id: UUID,
    kind: LinkKind,
  ) =>
    request<TaskLink>(
      `${taskPath(projectId, taskId)}/links`,
      jsonBody("POST", { target_task_id, kind }),
    ),
  deleteLink: (projectId: UUID, taskId: UUID, id: UUID) =>
    request<void>(
      `${taskPath(projectId, taskId)}/links/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    ),
  listFeed: (projectId: UUID, taskId: UUID) =>
    request<TaskFeedItem[]>(`${taskPath(projectId, taskId)}/feed`),
  listWatchers: (projectId: UUID, taskId: UUID) =>
    request<Watcher[]>(`${taskPath(projectId, taskId)}/watchers`),
  updateWatcher: (projectId: UUID, taskId: UUID, subscribed: boolean) =>
    request<Watcher>(
      `${taskPath(projectId, taskId)}/watchers/me`,
      jsonBody("PUT", { subscribed }),
    ),
  reorderTasks: (projectId: UUID, body: TaskReorder) =>
    request<void>(
      `/projects/${encodeURIComponent(projectId)}/tasks/reorder`,
      jsonBody("POST", body),
    ),
  createTask: (projectId: UUID, body: TaskCreate) =>
    request<Task>(
      `/projects/${encodeURIComponent(projectId)}/tasks`,
      jsonBody("POST", body),
    ),
  updateTask: (projectId: UUID, taskId: UUID, body: TaskUpdate) =>
    request<Task>(
      `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}`,
      jsonBody("PATCH", body),
    ),
  deleteTask: (projectId: UUID, taskId: UUID) =>
    request<void>(
      `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}`,
      { method: "DELETE" },
    ),
  listComments: (projectId: UUID, taskId: UUID) =>
    request<Comment[]>(
      `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/comments`,
    ),
  createComment: (projectId: UUID, taskId: UUID, body: CommentCreate) =>
    request<Comment>(
      `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/comments`,
      jsonBody("POST", body),
    ),
  updateComment: (
    projectId: UUID,
    taskId: UUID,
    commentId: UUID,
    body: string,
  ) =>
    request<Comment>(
      `${taskPath(projectId, taskId)}/comments/${encodeURIComponent(commentId)}`,
      jsonBody("PATCH", { body }),
    ),
  deleteComment: (projectId: UUID, taskId: UUID, commentId: UUID) =>
    request<void>(
      `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/comments/${encodeURIComponent(commentId)}`,
      { method: "DELETE" },
    ),
  listAttachments: (projectId: UUID, taskId: UUID) =>
    request<Attachment[]>(attachmentPath(projectId, taskId)),
  createAttachment: (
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
  },
  deleteAttachment: (projectId: UUID, taskId: UUID, attachmentId: UUID) =>
    request<void>(
      `${attachmentPath(projectId, taskId)}/${encodeURIComponent(attachmentId)}`,
      { method: "DELETE" },
    ),
  attachmentDownloadUrl: (projectId: UUID, taskId: UUID, attachmentId: UUID) =>
    apiUrl(
      `${attachmentPath(projectId, taskId)}/${encodeURIComponent(attachmentId)}/download`,
    ),
};

export type * from "./contract";
export { ApiError } from "./client";
export { assetUrl } from "./client";
