import { jsonBody, request } from "../client";
import { projectPath, taskPath } from "../paths";
import type { UUID } from "../types/common";
import type { ViewFilters } from "../types/projects";
import type {
  MyTask,
  Task,
  TaskCreate,
  TaskReorder,
  TaskUpdate,
} from "../types/tasks";

export const listTasks = (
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

export const listAllTasks = async (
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

export const listMyTasks = (limit = 100) =>
  request<MyTask[]>(`/tasks/mine?limit=${limit}`);

export const getTask = (projectId: UUID, taskId: UUID) =>
  request<Task>(taskPath(projectId, taskId));

export const archiveTask = (projectId: UUID, taskId: UUID, archived: boolean) =>
  request<Task>(
    `${taskPath(projectId, taskId)}/${archived ? "archive" : "unarchive"}`,
    { method: "POST" },
  );

export const reorderTasks = (projectId: UUID, body: TaskReorder) =>
  request<void>(
    `${projectPath(projectId)}/tasks/reorder`,
    jsonBody("POST", body),
  );

export const createTask = (projectId: UUID, body: TaskCreate) =>
  request<Task>(`${projectPath(projectId)}/tasks`, jsonBody("POST", body));

export const updateTask = (projectId: UUID, taskId: UUID, body: TaskUpdate) =>
  request<Task>(taskPath(projectId, taskId), jsonBody("PATCH", body));

export const deleteTask = (projectId: UUID, taskId: UUID) =>
  request<void>(taskPath(projectId, taskId), { method: "DELETE" });
